import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { aiServiceClient, AIServiceError } from "@/lib/ai-service";
import { createNotification } from "@/lib/notifications";
import { analysisCacheService } from "@/lib/cache";

/**
 * POST endpoint to analyze a CV using the Python AI Service
 */
export async function POST(request: NextRequest) {
  try {
    const { cvId, forceRefresh } = await request.json();

    if (!cvId) {
      return NextResponse.json({ error: "CV ID is required" }, { status: 400 });
    }

    // CACHE CHECK: Look for existing analysis (unless force refresh)
    if (!forceRefresh) {
      const cached = await analysisCacheService.get(cvId, "ATS");

      if (cached.hit && cached.data) {
        console.log(`[CV Analysis] Cache HIT - CV: ${cvId}`);
        return NextResponse.json({
          analysis: {
            id: cached.data.id,
            cvId,
            type: cached.data.type,
            score: cached.data.score,
            summary: cached.data.summary,
            findings: cached.data.findings,
            recommendations: cached.data.recommendations,
          },
          fromCache: true,
          cachedAt: cached.cachedAt,
          message: "Analysis retrieved from cache.",
        });
      }
    }

    console.log(`[CV Analysis] Cache MISS - calling Python AI Service`);

    // Fetch CV to verify it exists
    const cv = await prisma.cV.findUnique({
      where: { id: cvId },
    });

    if (!cv) {
      return NextResponse.json({ error: "CV not found" }, { status: 404 });
    }

    if (!cv.rawText && !cv.parsedData) {
      return NextResponse.json(
        { error: "CV has no text content to analyze" },
        { status: 400 }
      );
    }

    // Call Python AI Service for analysis
    const analysisResult = await aiServiceClient.analyzeCV(cvId);

    console.log(`[CV Analysis] Python AI Service complete - Score: ${analysisResult.ats_score}`);

    // Fetch the analysis record created by Python service
    const analysis = await prisma.analysis.findFirst({
      where: {
        cvId,
        type: "ATS",
        isLatest: true,
      },
      orderBy: { createdAt: "desc" },
    });

    // Create notification for user
    await createNotification({
      userId: cv.userId,
      type: "CV_ANALYSIS",
      title: "CV Analysis Complete",
      message: `Your CV analysis is ready with an ATS score of ${analysisResult.ats_score?.toFixed(0)}/100`,
      relatedType: "CV",
      relatedId: cv.id,
      actionUrl: `/cv/${cv.id}`,
    });

    return NextResponse.json({
      analysis: analysis || {
        cvId,
        type: "ATS",
        score: analysisResult.ats_score,
        summary: analysisResult.summary,
        findings: {
          personal_info: analysisResult.personal_info,
          professional_info: analysisResult.professional_info,
          skills: analysisResult.skills,
          ats_breakdown: analysisResult.ats_breakdown,
        },
        recommendations: analysisResult.ats_suggestions,
      },
      fromCache: false,
      source: "python-ai-service",
      message: "CV analyzed successfully with Python AI Service.",
    });
  } catch (error: any) {
    console.error("CV Analysis Error:", error);

    // Handle AI Service errors
    if (error.detail && error.status) {
      const aiError = error as AIServiceError;
      return NextResponse.json(
        { error: aiError.detail },
        { status: aiError.status }
      );
    }

    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

/**
 * GET endpoint to retrieve cached analysis and dashboard metrics (no AI, SQL only)
 */
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const cvId = searchParams.get("cvId");
    const type = searchParams.get("type") || "dashboard";

    if (!cvId) {
      return NextResponse.json({ error: "CV ID is required" }, { status: 400 });
    }

    // Try to get from Python AI service first (for fresh data)
    if (type === "analysis") {
      try {
        const analysis = await aiServiceClient.getCVAnalysis(cvId);
        return NextResponse.json({
          success: true,
          analysis,
          source: "python-ai-service",
        });
      } catch {
        // Fall through to database lookup
      }
    }

    if (type === "dashboard") {
      // Get dashboard metrics from cached data
      const metrics = await analysisCacheService.getDashboardMetrics(cvId);
      return NextResponse.json({
        success: true,
        metrics,
        source: "database",
      });
    }

    if (type === "recommendations") {
      // Try Python AI service first
      try {
        const recs = await aiServiceClient.getRecommendations(cvId);
        return NextResponse.json({
          success: true,
          recommendations: recs.recommendations,
          source: "python-ai-service",
        });
      } catch {
        // Fall back to database
        const recommendations = await analysisCacheService.getRecommendations(cvId);
        return NextResponse.json({
          success: true,
          recommendations,
          source: "database",
        });
      }
    }

    if (type === "all") {
      // Get all cached analyses
      const analyses = await analysisCacheService.getAllForCV(cvId);
      return NextResponse.json({
        success: true,
        analyses,
        source: "database",
      });
    }

    // Get specific analysis type
    const cached = await analysisCacheService.get(cvId, type.toUpperCase());
    if (cached.hit && cached.data) {
      return NextResponse.json({
        success: true,
        analysis: cached.data,
        source: "database",
      });
    }

    return NextResponse.json({
      success: false,
      message: "No cached analysis found",
    });
  } catch (error) {
    console.error("Analysis Retrieval Error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
