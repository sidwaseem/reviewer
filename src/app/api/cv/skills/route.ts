import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAIService } from "@/lib/ai/instance";
import { AITaskType } from "@/lib/ai/types/ai-types";
import { ExtractedSkills, SkillProficiency } from "@/lib/ai/types/cv-types";
import { skillsCacheService } from "@/lib/cache";

// Helper to map proficiency string to database level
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
    const { cvId, forceRefresh } = await request.json();

    if (!cvId) {
      return NextResponse.json({ error: "CV ID is required" }, { status: 400 });
    }

    // CACHE CHECK: Look for existing skills extraction
    if (!forceRefresh) {
      const cached = await skillsCacheService.get(cvId);

      if (cached.hit && cached.data) {
        console.log(`[Skills Extraction] Cache HIT - CV: ${cvId}`);
        return NextResponse.json({
          success: true,
          processedCount: cached.data.skills.length,
          extractedSkills: cached.data.extractedSkills,
          skills: cached.data.skills,
          fromCache: true,
          cachedAt: cached.cachedAt,
          message: "Skills retrieved from cache.",
        });
      }
    }

    console.log(`[Skills Extraction] Cache MISS - processing with AI`);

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

    // Mark any existing skill assessments as not latest
    await prisma.analysis.updateMany({
      where: { cvId, type: "SKILL_ASSESSMENT" },
      data: { isLatest: false },
    });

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
    ];

    let processedCount = 0;

    // Process each skill
    for (const skillItem of skillsToProcess) {
      const slug = skillItem.name.toLowerCase().replace(/[^a-z0-9]+/g, "-");

      const skill = await prisma.skill.upsert({
        where: { slug },
        update: {},
        create: {
          name: skillItem.name,
          slug,
          category: "Technical",
          description: skillItem.context,
        },
      });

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

    // Store the analysis (for future cache hits)
    await prisma.analysis.create({
      data: {
        cvId: cv.id,
        type: "SKILL_ASSESSMENT",
        score: null,
        summary: `Extracted ${processedCount} technical skills.`,
        findings: JSON.stringify(extractedSkills),
        recommendations: JSON.stringify(
          extractedSkills.overallAssessment.skillGaps || [],
        ),
        confidence: 0.9,
        isLatest: true,
      },
    });

    console.log(`[Skills Extraction] AI processing complete - ${processedCount} skills`);

    return NextResponse.json({
      success: true,
      processedCount,
      extractedSkills,
      fromCache: false,
      message: "Skills extracted successfully with AI.",
    });
  } catch (error) {
    console.error("Skills Extraction Error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 },
    );
  }
}

/**
 * GET endpoint to retrieve cached skills (no AI, SQL only)
 */
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const cvId = searchParams.get("cvId");

    if (!cvId) {
      return NextResponse.json({ error: "CV ID is required" }, { status: 400 });
    }

    // Get skills directly from database (no AI)
    const skills = await skillsCacheService.getSkillsFromDB(cvId);

    return NextResponse.json({
      success: true,
      skills: skills.map((cs) => ({
        id: cs.skill.id,
        name: cs.skill.name,
        category: cs.skill.category,
        level: cs.level,
        yearsOfExperience: cs.yearsOfExperience,
        confidence: cs.confidence,
      })),
      count: skills.length,
      source: "database",
    });
  } catch (error) {
    console.error("Skills Retrieval Error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 },
    );
  }
}
