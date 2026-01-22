import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAIService } from "@/lib/ai/instance";
import { AITaskType } from "@/lib/ai/types/ai-types";
import { CVAnalysis } from "@/lib/ai/types/cv-types";
import { createNotification } from "@/lib/notifications";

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

    // Save analysis to database
    const analysis = await prisma.analysis.create({
      data: {
        cvId: cv.id,
        type: "OVERALL_SCORE",
        score: analysisResult.overallScore,
        summary: analysisResult.summary,
        findings: JSON.stringify(analysisResult), // Store full JSON result
        recommendations: JSON.stringify(
          analysisResult.topPriorityActions?.map((a) => a.action) || [],
        ),
        confidence: 0.9, // Placeholder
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

    return NextResponse.json({
      analysis,
    });
  } catch (error) {
    console.error("CV Analysis Error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 },
    );
  }
}
