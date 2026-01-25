import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { getAIService } from "@/lib/ai/instance";
import { JobMatchingService } from "@/lib/ai/services/JobMatchingService";
import { jobMatchCacheService } from "@/lib/cache";

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);

    if (!session || !session.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const { cvId, jobId, forceRefresh } = body;

    if (!cvId) {
      return NextResponse.json({ error: "CV ID is required" }, { status: 400 });
    }

    const aiService = getAIService();
    const matchingService = new JobMatchingService(aiService);

    let result;

    if (jobId) {
      // Single match with cache support
      result = await matchingService.matchCVToJob(cvId, jobId, forceRefresh);
    } else {
      // Batch match (find best jobs for CV) with optimized caching
      result = await matchingService.findBestMatchesForCV(cvId);
    }

    return NextResponse.json(result);
  } catch (error: any) {
    console.error("Error matching job:", error);
    return NextResponse.json(
      { error: error.message || "Internal Server Error" },
      { status: 500 }
    );
  }
}

/**
 * GET endpoint for SQL-based operations (no AI needed)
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

    const aiService = getAIService();
    const matchingService = new JobMatchingService(aiService);

    if (type === "recommendations") {
      // Get job recommendations based on skill overlap (SQL-based)
      const recommendations = await matchingService.getRecommendedJobs(cvId);
      return NextResponse.json({
        success: true,
        recommendations,
        source: "database",
        message: "Recommendations generated from skill overlap analysis.",
      });
    }

    if (type === "gaps" && jobId) {
      // Get skill gaps for a specific job (SQL-based)
      const gaps = await matchingService.getSkillGaps(cvId, jobId);
      return NextResponse.json({
        success: true,
        ...gaps,
        source: "database",
        message: "Skill gaps calculated from database.",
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

    return NextResponse.json({
      error: "Invalid request. Provide jobId or type parameter.",
    }, { status: 400 });
  } catch (error: any) {
    console.error("Error retrieving matches:", error);
    return NextResponse.json(
      { error: error.message || "Internal Server Error" },
      { status: 500 }
    );
  }
}
