import { AIService } from "./ai-service";
import { AITask, AITaskType } from "../types/ai-types";
import { prisma } from "@/lib/prisma";

export class JobMatchingService {
  private aiService: AIService;

  constructor(aiService: AIService) {
    this.aiService = aiService;
  }

  /**
   * Match a CV against a specific Job
   */
  async matchCVToJob(cvId: string, jobId: string) {
    // Fetch CV and Job data
    const cv = await prisma.cV.findUnique({
      where: { id: cvId },
      include: { skills: { include: { skill: true } } },
    });

    const job = await prisma.job.findUnique({
      where: { id: jobId },
      include: { skills: { include: { skill: true } } },
    });

    if (!cv || !job) {
      throw new Error("CV or Job not found");
    }

    // Prepare data for AI
    const cvData = {
      rawText: cv.rawText, // Prefer raw text for full context
      parsedData: cv.parsedData ? JSON.parse(cv.parsedData) : null,
      skills: cv.skills.map((s: any) => ({
        name: s.skill.name,
        level: s.level,
        years: s.yearsOfExperience,
      })),
    };

    const jobDescription = `
      Title: ${job.title}
      Description: ${job.description}
      Requirements: ${job.requirements}
      Responsibilities: ${job.responsibilities}
      Qualifications: ${job.qualifications}
      Skills: ${job.skills.map((s: any) => `${s.skill.name} (${s.isRequired ? "Required" : "Preferred"})`).join(", ")}
    `;

    // Execute AI task
    const task: AITask = {
      id: `match-${cvId}-${jobId}`,
      type: "job-matching",
      complexity: "moderate",
      priority: "high",
      input: {
        cvData,
        jobDescription,
      },
      createdAt: new Date(),
      options: {
        temperature: 0.3,
      },
    };

    const response = await this.aiService.executeTask(task);

    if (!response.success || !response.data) {
      throw new Error("Failed to generate match analysis");
    }

    const matchData = response.data as any;

    // Save match to database
    const match = await prisma.jobMatch.create({
      data: {
        cvId,
        jobId,
        overallScore: matchData.matchScore,
        skillScore: matchData.breakdown?.skillsMatch?.score,
        experienceScore: matchData.breakdown?.experienceMatch?.score,
        educationScore: matchData.breakdown?.educationMatch?.score,
        matchDetails: JSON.stringify(matchData.breakdown),
        strengths: JSON.stringify(matchData.recommendation?.reasoning || []), // Adapting to schema
        gaps: JSON.stringify(matchData.breakdown?.skillsMatch?.missing || []),
        status: "SUGGESTED",
        employerNotes: matchData.summary,
      },
    });

    return match;
  }

  /**
   * Find best job matches for a CV
   */
  async findBestMatchesForCV(cvId: string, limit: number = 5) {
    const cv = await prisma.cV.findUnique({ where: { id: cvId } });
    if (!cv) throw new Error("CV not found");

    // Fetch open jobs
    // In a real app, we might use vector search or keyword filtering first
    // For now, we'll fetch recent jobs
    const jobs = await prisma.job.findMany({
      where: { status: "PUBLISHED" },
      orderBy: { createdAt: "desc" },
      take: 10, // Limit context window usage
    });

    if (jobs.length === 0) return [];

    const cvData = {
      rawText: cv.rawText,
      parsedData: cv.parsedData ? JSON.parse(cv.parsedData) : null,
    };

    // For batch matching, we need a different approach or multiple calls
    // The current provider implementation uses templates based on task.type
    // If 'job-matching' template is for single match, we can't use it for batch easily
    // unless we override the prompt or use a different task type.

    // For now, let's just do sequential matching (or parallel) for the top jobs
    // This is more robust than a huge context window

    const results = [];
    for (const job of jobs) {
      try {
        // Check if match already exists
        const existingMatch = await prisma.jobMatch.findFirst({
          where: { cvId, jobId: job.id },
        });

        if (existingMatch) {
          results.push(existingMatch);
        } else {
          const match = await this.matchCVToJob(cvId, job.id);
          results.push(match);
        }
      } catch (error) {
        console.error(`Failed to match job ${job.id}`, error);
      }
    }

    return results
      .sort((a, b) => b.overallScore - a.overallScore)
      .slice(0, limit);
  }
}
