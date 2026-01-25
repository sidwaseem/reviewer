import { AIService } from "./ai-service";
import { AITask } from "../types/ai-types";
import { prisma } from "@/lib/prisma";
import { jobMatchCacheService } from "@/lib/cache";

export class JobMatchingService {
  private aiService: AIService;

  constructor(aiService: AIService) {
    this.aiService = aiService;
  }

  /**
   * Match a CV against a specific Job (with caching)
   */
  async matchCVToJob(cvId: string, jobId: string, forceRefresh: boolean = false) {
    // CACHE CHECK: Look for existing match
    if (!forceRefresh) {
      const cached = await jobMatchCacheService.get(cvId, jobId);
      if (cached.hit && cached.data) {
        console.log(`[Job Matching] Cache HIT - CV: ${cvId}, Job: ${jobId}`);
        return {
          ...cached.data,
          fromCache: true,
          cachedAt: cached.cachedAt,
        };
      }
    }

    console.log(`[Job Matching] Cache MISS - processing with AI`);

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
      rawText: cv.rawText,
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

    // Save match to database (for future cache hits)
    const match = await prisma.jobMatch.create({
      data: {
        cvId,
        jobId,
        overallScore: matchData.matchScore,
        skillScore: matchData.breakdown?.skillsMatch?.score,
        experienceScore: matchData.breakdown?.experienceMatch?.score,
        educationScore: matchData.breakdown?.educationMatch?.score,
        matchDetails: JSON.stringify(matchData.breakdown),
        strengths: JSON.stringify(matchData.recommendation?.reasoning || []),
        gaps: JSON.stringify(matchData.breakdown?.skillsMatch?.missing || []),
        status: "SUGGESTED",
        employerNotes: matchData.summary,
      },
    });

    console.log(`[Job Matching] AI processing complete - Score: ${matchData.matchScore}`);

    return {
      ...match,
      fromCache: false,
    };
  }

  /**
   * Find best job matches for a CV (optimized with batch caching)
   */
  async findBestMatchesForCV(cvId: string, limit: number = 5) {
    const cv = await prisma.cV.findUnique({ where: { id: cvId } });
    if (!cv) throw new Error("CV not found");

    // Fetch open jobs
    const jobs = await prisma.job.findMany({
      where: { status: "PUBLISHED" },
      orderBy: { createdAt: "desc" },
      take: 20, // Get more jobs to filter from cache
    });

    if (jobs.length === 0) return [];

    const jobIds = jobs.map((j) => j.id);

    // BATCH CACHE CHECK: Get all existing matches in ONE query
    const existingMatches = await prisma.jobMatch.findMany({
      where: {
        cvId,
        jobId: { in: jobIds },
      },
      include: {
        job: {
          select: { title: true, company: { select: { name: true } } },
        },
      },
    });

    const matchedJobIds = new Set(existingMatches.map((m) => m.jobId));
    const unmatchedJobs = jobs.filter((j) => !matchedJobIds.has(j.id));

    console.log(
      `[Job Matching] Found ${existingMatches.length} cached matches, ${unmatchedJobs.length} need AI processing`
    );

    // Process unmatched jobs (limit AI calls)
    const maxNewMatches = Math.min(unmatchedJobs.length, limit - existingMatches.length);
    const newMatches = [];

    for (let i = 0; i < maxNewMatches; i++) {
      try {
        const match = await this.matchCVToJob(cvId, unmatchedJobs[i].id);
        newMatches.push(match);
      } catch (error) {
        console.error(`Failed to match job ${unmatchedJobs[i].id}`, error);
      }
    }

    // Combine cached and new matches
    const allMatches = [
      ...existingMatches.map((m) => ({
        ...m,
        jobTitle: m.job.title,
        companyName: m.job.company?.name,
        fromCache: true,
      })),
      ...newMatches,
    ];

    // Sort by score and return top matches
    return allMatches
      .sort((a, b) => b.overallScore - a.overallScore)
      .slice(0, limit);
  }

  /**
   * Get job recommendations based on skill overlap (SQL-based, no AI)
   */
  async getRecommendedJobs(cvId: string, limit: number = 10) {
    return jobMatchCacheService.getRecommendedJobs(cvId, limit);
  }

  /**
   * Get skill gaps for a specific job (SQL-based, no AI)
   */
  async getSkillGaps(cvId: string, jobId: string) {
    // Get CV skills
    const cvSkills = await prisma.cVSkill.findMany({
      where: { cvId },
      include: { skill: true },
    });
    const cvSkillMap = new Map(cvSkills.map((cs) => [cs.skillId, cs]));

    // Get job required skills
    const jobSkills = await prisma.jobSkill.findMany({
      where: { jobId },
      include: { skill: true },
      orderBy: { priority: "desc" },
    });

    const gaps = [];
    const matches = [];

    for (const js of jobSkills) {
      const cvSkill = cvSkillMap.get(js.skillId);
      if (cvSkill) {
        matches.push({
          skill: js.skill.name,
          required: js.isRequired,
          requiredLevel: js.minimumLevel,
          cvLevel: cvSkill.level,
          yearsHave: cvSkill.yearsOfExperience,
          yearsRequired: js.yearsRequired,
        });
      } else {
        gaps.push({
          skill: js.skill.name,
          category: js.skill.category,
          isRequired: js.isRequired,
          minimumLevel: js.minimumLevel,
          yearsRequired: js.yearsRequired,
        });
      }
    }

    return {
      gaps,
      matches,
      totalRequired: jobSkills.filter((js) => js.isRequired).length,
      matchPercentage: Math.round(
        (matches.length / Math.max(jobSkills.length, 1)) * 100
      ),
    };
  }
}
