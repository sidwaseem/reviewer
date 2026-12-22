import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { aiServiceClient, AIServiceError } from "@/lib/ai-service";
import { skillsCacheService } from "@/lib/cache";
import {
  createRouteContext,
  createTrackedErrorResponse,
  cvAnalysisResponseSchema,
  ensureAiResponseWithinGuardrail,
  ensureCvIdWithinGuardrail,
  recordRouteSuccess,
} from "@/lib/production";
import { AppError } from "@/lib/utils/errors";

// Helper to map proficiency string to database level
function mapProficiencyToLevel(proficiency: string): string {
  switch (proficiency?.toLowerCase()) {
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

/**
 * POST endpoint to extract skills from CV using Python AI Service
 * Uses the analysis endpoint which includes skills extraction
 */
export async function POST(request: NextRequest) {
  const context = createRouteContext(
    "cv-skills-extract",
    request.headers.get("x-request-id"),
  );

  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    context.userId = session.user.id;

    const { cvId: rawCvId, forceRefresh } = await request.json();
    const cvId = ensureCvIdWithinGuardrail(rawCvId);
    context.entityType = "CV";
    context.entityId = cvId;

    // CACHE CHECK: Look for existing skills extraction
    if (!forceRefresh) {
      const cached = await skillsCacheService.get(cvId);

      if (cached.hit && cached.data) {
        console.log(`[Skills Extraction] Cache HIT - CV: ${cvId}`);
        await recordRouteSuccess(context, "CV skills served from cache", {
          fromCache: true,
          processedCount: cached.data.skills?.length || 0,
        });
        return NextResponse.json({
          success: true,
          processedCount: cached.data.skills?.length || 0,
          extractedSkills: cached.data.extractedSkills,
          skills: cached.data.skills,
          fromCache: true,
          cachedAt: cached.cachedAt,
          message: "Skills retrieved from cache.",
        });
      }
    }

    console.log(`[Skills Extraction] Cache MISS - calling Python AI Service`);

    // Fetch CV to verify it exists
    const cv = await prisma.cV.findUnique({
      where: { id: cvId },
    });

    if (!cv) {
      return NextResponse.json({ error: "CV not found" }, { status: 404 });
    }

    // Get analysis from Python AI Service (which includes skills)
    let analysisResult;
    try {
      // Try to get existing analysis first
      analysisResult = ensureAiResponseWithinGuardrail(
        await aiServiceClient.getCVAnalysis(cvId),
        cvAnalysisResponseSchema,
        "cv-skills-existing-analysis",
      );
    } catch {
      // If no analysis exists, trigger one
      console.log(`[Skills Extraction] No existing analysis - triggering analysis`);
      analysisResult = ensureAiResponseWithinGuardrail(
        await aiServiceClient.analyzeCV(cvId),
        cvAnalysisResponseSchema,
        "cv-skills-analysis",
      );
    }

    // Extract skills from analysis result
    const skills = analysisResult.skills || {
      technical: [],
      soft: [],
      languages: [],
      tools: [],
    };

    // Flatten all skills for processing
    const allSkills = [
      ...skills.technical.map((s: string) => ({ name: s, category: "Technical" })),
      ...skills.soft.map((s: string) => ({ name: s, category: "Soft Skills" })),
      ...skills.languages.map((s: string) => ({ name: s, category: "Languages" })),
      ...skills.tools.map((s: string) => ({ name: s, category: "Tools" })),
    ];

    let processedCount = 0;

    // Process each skill and save to database
    for (const skillItem of allSkills) {
      const slug = skillItem.name.toLowerCase().replace(/[^a-z0-9]+/g, "-");

      try {
        const skill = await prisma.skill.upsert({
          where: { slug },
          update: {},
          create: {
            name: skillItem.name,
            slug,
            category: skillItem.category,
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
            level: "INTERMEDIATE",
            mentions: { increment: 1 },
          },
          create: {
            cvId: cv.id,
            skillId: skill.id,
            level: "INTERMEDIATE",
            mentions: 1,
          },
        });

        processedCount++;
      } catch (err) {
        console.warn(`Failed to process skill ${skillItem.name}:`, err);
      }
    }

    // Store skills analysis reference for caching
    // Note: Don't set isLatest=true as that's only for ATS analysis
    await prisma.analysis.upsert({
      where: {
        id: `${cvId}-skills`,
      },
      update: {
        summary: `Extracted ${processedCount} skills.`,
        findings: JSON.stringify(skills),
        // Don't update isLatest - preserve ATS analysis as the "latest" for display
      },
      create: {
        id: `${cvId}-skills`,
        cvId: cv.id,
        type: "SKILLS",
        summary: `Extracted ${processedCount} skills.`,
        findings: JSON.stringify(skills),
        isLatest: false, // Skills analysis shouldn't be marked as "latest" - ATS is the main one
      },
    });

    console.log(`[Skills Extraction] Complete - ${processedCount} skills processed`);
    await recordRouteSuccess(context, "CV skills extracted successfully", {
      processedCount,
      fromCache: false,
    });

    return NextResponse.json({
      success: true,
      processedCount,
      extractedSkills: skills,
      fromCache: false,
      source: "python-ai-service",
      message: "Skills extracted successfully.",
    });
  } catch (error: any) {
    if (error?.detail && error?.status) {
      const aiError = error as AIServiceError;
      return createTrackedErrorResponse(
        new AppError(aiError.detail, aiError.status, "AI_SERVICE_ERROR"),
        request,
        context,
      );
    }

    return createTrackedErrorResponse(error, request, context);
  }
}

/**
 * GET endpoint to retrieve cached skills (no AI, SQL only)
 */
export async function GET(request: NextRequest) {
  const context = createRouteContext(
    "cv-skills-read",
    request.headers.get("x-request-id"),
  );

  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    context.userId = session.user.id;
    const { searchParams } = new URL(request.url);
    const cvId = ensureCvIdWithinGuardrail(searchParams.get("cvId"));
    context.entityType = "CV";
    context.entityId = cvId;

    // Get skills directly from database (no AI)
    const skills = await skillsCacheService.getSkillsFromDB(cvId);
    await recordRouteSuccess(context, "Fetched CV skills from database", {
      count: skills.length,
    });

    return NextResponse.json({
      success: true,
      skills: skills.map((cs: any) => ({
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
    return createTrackedErrorResponse(error, request, context);
  }
}
