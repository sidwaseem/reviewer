import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { aiServiceClient, AIServiceError } from "@/lib/ai-service";
import { jobMatchCacheService } from "@/lib/cache";
import { prisma } from "@/lib/prisma";

/**
 * POST endpoint to match CV against jobs using Python AI Service
 */
export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);

    if (!session || !session.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const { cvId, topN = 10, forceRefresh } = body;

    if (!cvId) {
      return NextResponse.json({ error: "CV ID is required" }, { status: 400 });
    }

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
    const matchResult = await aiServiceClient.matchJobs(cvId, topN);

    console.log(`[Job Match] Python AI Service complete - ${matchResult.total_matches} matches`);

    return NextResponse.json({
      success: true,
      ...matchResult,
      fromCache: false,
      source: "python-ai-service",
    });
  } catch (error: any) {
    console.error("Job Match Error:", error);

    // Handle AI Service errors (structured errors from Python service)
    if (error.detail && error.status) {
      const aiError = error as AIServiceError;
      return NextResponse.json(
        { error: aiError.detail },
        { status: aiError.status }
      );
    }

    // Handle fetch/network errors
    if (error.cause?.code === "ECONNREFUSED") {
      return NextResponse.json(
        {
          error: "AI service is not available",
          message: "The job matching service is temporarily unavailable. Please try again in a few moments.",
          suggestion: "You can view cached matches in the meantime by refreshing the page.",
        },
        { status: 503 }
      );
    }

    // Handle timeout errors
    if (error.name === "AbortError" || error.message?.includes("timeout")) {
      return NextResponse.json(
        {
          error: "Request timed out",
          message: "Job matching is taking longer than expected. This usually happens with complex CVs or many jobs.",
          suggestion: "Try reducing the number of jobs to match against or contact support if the issue persists.",
        },
        { status: 408 }
      );
    }

    return NextResponse.json(
      {
        error: error.message || "Internal Server Error",
        message: "An unexpected error occurred during job matching.",
        suggestion: "Please try again. If the problem persists, contact support with the error details.",
      },
      { status: 500 }
    );
  }
}

/**
 * GET endpoint for cached job matches (no AI needed)
 */
export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);

    if (!session || !session.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const cvId = searchParams.get("cvId");
    const jobId = searchParams.get("jobId");
    const type = searchParams.get("type") || "matches";

    if (!cvId) {
      return NextResponse.json({ error: "CV ID is required" }, { status: 400 });
    }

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
    console.error("Error retrieving matches:", error);
    return NextResponse.json(
      { error: error.message || "Internal Server Error" },
      { status: 500 }
    );
  }
}
