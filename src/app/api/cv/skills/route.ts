import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAIService } from "@/lib/ai/instance";
import { AITaskType } from "@/lib/ai/types/ai-types";
import { ExtractedSkills, SkillProficiency } from "@/lib/ai/types/cv-types";

// SkillLevel as string union type to match database schema
type SkillLevel = "BEGINNER" | "INTERMEDIATE" | "ADVANCED" | "EXPERT";

// Helper to map proficiency string to string
function mapProficiencyToLevel(proficiency: SkillProficiency): string {
  switch (proficiency.toLowerCase()) {
    case "beginner":
      return "BEGINNER";
    case "intermediate":
      return "INTERMEDIATE";
    case "advanced":
      return "ADVANCED";
    case "expert":
      return "EXPERT";
    default:
      return "INTERMEDIATE";
  }
}

export async function POST(request: NextRequest) {
  try {
    const { cvId } = await request.json();

    if (!cvId) {
      return NextResponse.json({ error: "CV ID is required" }, { status: 400 });
    }

    // Fetch CV
    const cv = await prisma.cV.findUnique({
      where: { id: cvId },
    });

    if (!cv) {
      return NextResponse.json({ error: "CV not found" }, { status: 404 });
    }

    if (!cv.rawText && !cv.parsedData) {
      return NextResponse.json(
        { error: "CV has no text content to analyze" },
        { status: 400 },
      );
    }

    // Prepare input for AI
    const cvContent = cv.rawText || JSON.stringify(cv.parsedData);

    // Extract skills using AI
    const aiService = getAIService();
    const result = await aiService.executeTask({
      id: crypto.randomUUID(),
      type: "skills-extraction" as AITaskType,
      complexity: "moderate",
      input: { cvText: cvContent },
      priority: "normal",
      createdAt: new Date(),
    });

    if (!result.success) {
      return NextResponse.json(
        { error: result.error?.message || "Failed to extract skills" },
        { status: 500 },
      );
    }

    const extractedSkills = result.data as ExtractedSkills;
    const skillsToProcess = [
      ...extractedSkills.technical.programming,
      ...extractedSkills.technical.frameworks,
      ...extractedSkills.technical.databases,
      ...extractedSkills.technical.cloud,
      ...extractedSkills.technical.devops,
      ...extractedSkills.technical.tools,
      ...extractedSkills.technical.other,
      // Map soft skills if needed, but schema might differentiate or store them differently
      // For now focusing on technical skills which usually map to "Skill" entity
    ];

    let processedCount = 0;

    // Process each skill
    for (const skillItem of skillsToProcess) {
      // 1. Find or create the master Skill
      const slug = skillItem.name.toLowerCase().replace(/[^a-z0-9]+/g, "-");

      const skill = await prisma.skill.upsert({
        where: { slug },
        update: {}, // Don't update if exists
        create: {
          name: skillItem.name,
          slug,
          category: "Technical", // Simplified
          description: skillItem.context,
        },
      });

      // 2. Create CVSkill entry
      await prisma.cVSkill.upsert({
        where: {
          cvId_skillId: {
            cvId: cv.id,
            skillId: skill.id,
          },
        },
        update: {
          level: mapProficiencyToLevel(skillItem.proficiency),
          yearsOfExperience: skillItem.yearsOfExperience,
          confidence: skillItem.confidence,
          context: skillItem.context,
          mentions: { increment: 1 },
        },
        create: {
          cvId: cv.id,
          skillId: skill.id,
          level: mapProficiencyToLevel(skillItem.proficiency),
          yearsOfExperience: skillItem.yearsOfExperience,
          confidence: skillItem.confidence,
          context: skillItem.context,
          mentions: 1,
        },
      });

      processedCount++;
    }

    // Also store the raw analysis
    await prisma.analysis.create({
      data: {
        cvId: cv.id,
        type: "SKILL_ASSESSMENT",
        score: null, // Could calculate a score based on skills
        summary: `Extracted ${processedCount} technical skills.`,
        findings: JSON.stringify(extractedSkills),
        recommendations: JSON.stringify(
          extractedSkills.overallAssessment.skillGaps || [],
        ),
        confidence: 0.9,
      },
    });

    return NextResponse.json({
      success: true,
      processedCount,
      extractedSkills,
    });
  } catch (error) {
    console.error("Skills Extraction Error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 },
    );
  }
}
