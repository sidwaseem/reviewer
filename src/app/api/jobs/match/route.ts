import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { aiServiceClient, AIServiceError } from "@/lib/ai-service";
import { jobMatchCacheService } from "@/lib/cache";
import { prisma } from "@/lib/prisma";
import {
  createRouteContext,
  createTrackedErrorResponse,
  ensureAiResponseWithinGuardrail,
  ensureCvIdWithinGuardrail,
  ensureTopNWithinGuardrail,
  jobMatchListResponseSchema,
  recordRouteSuccess,
} from "@/lib/production";
import { AppError } from "@/lib/utils/errors";

/**
 * POST endpoint to match CV against jobs using Python AI Service
 */
export async function POST(req: NextRequest) {
  const context = createRouteContext(
    "jobs-match",
    req.headers.get("x-request-id"),
  );

  try {
    const session = await getServerSession(authOptions);

    if (!session || !session.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    context.userId = session.user.id;
    const body = await req.json();
    const cvId = ensureCvIdWithinGuardrail(body.cvId);
    const topN = ensureTopNWithinGuardrail(body.topN ?? 10);
    const forceRefresh = body.forceRefresh;
    context.entityType = "CV";
    context.entityId = cvId;

    // Check cache first (unless force refresh)
    if (!forceRefresh) {
      const cachedMatches = await jobMatchCacheService.getAllForCV(cvId);
      if (cachedMatches.length > 0) {
        console.log(`[Job Match] Cache HIT - CV: ${cvId}, ${cachedMatches.length} matches`);
        const matchedList: any[] = cachedMatches.map((m: any) => {
          return {
            job_id: m.jobId,
            job_title: m.jobTitle || "Unknown",
            company: m.companyName || "Unknown",
            location: m?.location || "Unknown",
            match_score: m.overallScore || 0,
            skill_score: m.skillScore || 0,
            experience_score: m.experienceScore || 0,
            match_breakdown: m.matchDetails || {},
            match_reasons: m.strengths || [],
            strengths: m.strengths || [],
            gaps: m.gaps || []
          }
        })

        await recordRouteSuccess(context, "Job matches served from cache", {
          fromCache: true,
          totalMatches: cachedMatches.length,
        });
        return NextResponse.json({
          success: true,
          cv_id: cvId,
          matches: matchedList,
          total_matches: cachedMatches.length,
          fromCache: true,
          source: "database",
        });
      }
    }

    console.log(`[Job Match] Cache MISS - calling Python AI Service`);

    // Call Python AI Service for job matching
    const matchResult = ensureAiResponseWithinGuardrail(
      await aiServiceClient.matchJobs(cvId, topN),
      jobMatchListResponseSchema,
      "job-match",
    );

    console.log(`[Job Match] Python AI Service complete - ${matchResult.total_matches} matches`);
    await recordRouteSuccess(context, "Job matches generated successfully", {
      fromCache: false,
      totalMatches: matchResult.total_matches,
      topN,
    });

    return NextResponse.json({
      success: true,
      ...matchResult,
      fromCache: false,
      source: "python-ai-service",
    });
  } catch (error: any) {
    if (error.detail && error.status) {
      const aiError = error as AIServiceError;
      return createTrackedErrorResponse(
        new AppError(aiError.detail, aiError.status, "AI_SERVICE_ERROR"),
        req,
        context,
      );
    }

    // Handle fetch/network errors
    if (error.cause?.code === "ECONNREFUSED") {
      return createTrackedErrorResponse(
        new AppError(
          "The job matching service is temporarily unavailable. Please try again in a few moments.",
          503,
          "AI_SERVICE_UNAVAILABLE",
        ),
        req,
        context,
      );
    }

    // Handle timeout errors
    if (error.name === "AbortError" || error.message?.includes("timeout")) {
      return createTrackedErrorResponse(
        new AppError(
          "Job matching is taking longer than expected. Try reducing the number of jobs to match against.",
          408,
          "AI_SERVICE_TIMEOUT",
        ),
        req,
        context,
      );
    }

    return createTrackedErrorResponse(error, req, context);
  }
}

/**
 * GET endpoint for cached job matches (no AI needed)
 */
export async function GET(req: NextRequest) {
  const context = createRouteContext(
    "jobs-match-read",
    req.headers.get("x-request-id"),
  );

  try {
    const session = await getServerSession(authOptions);

    if (!session || !session.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    context.userId = session.user.id;
    const { searchParams } = new URL(req.url);
    const cvId = ensureCvIdWithinGuardrail(searchParams.get("cvId"));
    const jobId = searchParams.get("jobId");
    const type = searchParams.get("type") || "matches";
    context.entityType = "CV";
    context.entityId = cvId;

    if (type === "recommendations") {
      // Get job recommendations based on stored matches
      const matches = await prisma.jobMatch.findMany({
        where: { cvId },
        include: {
          job: {
            include: {
              company: true,
            },
          },
        },
        orderBy: { overallScore: "desc" },
        take: 10,
      });

      await recordRouteSuccess(context, "Fetched job recommendations from cache", { type, count: matches.length });
      return NextResponse.json({
        success: true,
        recommendations: matches.map((m) => ({
          job_id: m.jobId,
          job_title: m.job.title,
          company: m.job.company?.name || "Unknown",
          location: m.job.location,
          match_score: m.overallScore,
          skill_score: m.skillScore,
          experience_score: m.experienceScore,
        })),
        source: "database",
        message: "Recommendations retrieved from stored matches.",
      });
    }

    if (type === "gaps" && jobId) {
      // Get skill gaps for a specific job match
      const match = await prisma.jobMatch.findFirst({
        where: { cvId, jobId },
      });

      if (match) {
        await recordRouteSuccess(context, "Fetched job match gaps", { type, jobId });
        return NextResponse.json({
          success: true,
          gaps: match.gaps ? JSON.parse(match.gaps as string) : [],
          strengths: match.strengths ? JSON.parse(match.strengths as string) : [],
          source: "database",
        });
      }

      return NextResponse.json({
        success: false,
        message: "No match found for this CV and job combination.",
      });
    }

    if (type === "cached") {
      // Get all cached matches for a CV
      const matches = await jobMatchCacheService.getAllForCV(cvId);
      await recordRouteSuccess(context, "Fetched cached job matches", { type, count: matches.length });
      return NextResponse.json({
        success: true,
        matches,
        count: matches.length,
        source: "database",
      });
    }

    // Default: Get single cached match
    if (jobId) {
      const cached = await jobMatchCacheService.get(cvId, jobId);
      if (cached.hit) {
        await recordRouteSuccess(context, "Fetched cached job match", { type, jobId });
        return NextResponse.json({
          success: true,
          match: cached.data,
          source: "database",
        });
      }
      return NextResponse.json({
        success: false,
        message: "No cached match found. Use POST to generate.",
      });
    }

    // Get all matches for CV
    const matches = await prisma.jobMatch.findMany({
      where: { cvId },
      include: {
        job: {
          include: {
            company: true,
          },
        },
      },
      orderBy: { overallScore: "desc" },
    });

    await recordRouteSuccess(context, "Fetched job matches from database", { type, count: matches.length });
    return NextResponse.json({
      success: true,
      cv_id: cvId,
      matches: matches.map((m) => ({
        job_id: m.jobId,
        job_title: m.job.title,
        company: m.job.company?.name || "Unknown",
        location: m.job.location,
        match_score: m.overallScore,
        skill_score: m.skillScore,
        experience_score: m.experienceScore,
        match_breakdown: m.matchDetails ? JSON.parse(m.matchDetails as string) : {},
        match_reasons: m.strengths ? JSON.parse(m.strengths as string) : [],
      })),
      total_matches: matches.length,
      source: "database",
    });
  } catch (error: any) {
    return createTrackedErrorResponse(error, req, context);
  }
}
