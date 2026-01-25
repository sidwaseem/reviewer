import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAIService } from "@/lib/ai/instance";
import { AITaskType } from "@/lib/ai/types/ai-types";
import { CVAnalysis } from "@/lib/ai/types/cv-types";
import { createNotification } from "@/lib/notifications";
import { analysisCacheService } from "@/lib/cache";

export async function POST(request: NextRequest) {
  try {
    const { cvId, forceRefresh } = await request.json();

    if (!cvId) {
      return NextResponse.json({ error: "CV ID is required" }, { status: 400 });
    }

    // CACHE CHECK: Look for existing analysis
    if (!forceRefresh) {
      const cached = await analysisCacheService.get(cvId, "OVERALL_SCORE");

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

    console.log(`[CV Analysis] Cache MISS - processing with AI`);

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

    // Mark existing analyses as not latest
    await prisma.analysis.updateMany({
      where: { cvId, type: "OVERALL_SCORE" },
      data: { isLatest: false },
    });

    // Prepare input for AI
    const cvContent = cv.rawText || JSON.stringify(cv.parsedData);

    // Analyze CV using AI
    const aiService = getAIService();
    const result = await aiService.executeTask({
      id: crypto.randomUUID(),
      type: "cv-analysis" as AITaskType,
      complexity: "complex",
      input: { cvText: cvContent },
      priority: "normal",
      createdAt: new Date(),
    });

    if (!result.success) {
      return NextResponse.json(
        { error: result.error?.message || "Failed to analyze CV" },
        { status: 500 },
      );
    }

    const analysisResult = result.data as CVAnalysis;

    // Save analysis to database (for future cache hits)
    const analysis = await prisma.analysis.create({
      data: {
        cvId: cv.id,
        type: "OVERALL_SCORE",
        score: analysisResult.overallScore,
        summary: analysisResult.summary,
        findings: JSON.stringify(analysisResult),
        recommendations: JSON.stringify(
          analysisResult.topPriorityActions?.map((a) => a.action) || [],
        ),
        confidence: 0.9,
        isLatest: true,
      },
    });

    // Update CV status
    await prisma.cV.update({
      where: { id: cvId },
      data: { status: "ANALYZED" },
    });

    // Create notification for user
    await createNotification({
      userId: cv.userId,
      type: "CV_ANALYSIS",
      title: "CV Analysis Complete",
      message: `Your CV analysis is ready with a score of ${analysisResult.overallScore}/100`,
      relatedType: "CV",
      relatedId: cv.id,
      actionUrl: `/cv/${cv.id}`,
    });

    console.log(`[CV Analysis] AI processing complete - Score: ${analysisResult.overallScore}`);

    return NextResponse.json({
      analysis,
      fromCache: false,
      message: "CV analyzed successfully with AI.",
    });
  } catch (error) {
    console.error("CV Analysis Error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 },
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
      // Get improvement recommendations from cached analyses
      const recommendations = await analysisCacheService.getRecommendations(cvId);
      return NextResponse.json({
        success: true,
        recommendations,
        source: "database",
      });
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
      { status: 500 },
    );
  }
}
