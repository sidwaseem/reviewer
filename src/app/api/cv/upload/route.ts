import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { extractText } from "@/lib/cv/parser";
import { getAIService } from "@/lib/ai/instance";
import { AITaskType } from "@/lib/ai/types/ai-types";

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);

    if (!session || !session.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const formData = await request.formData();
    const file = formData.get("file") as File;

    if (!file) {
      return NextResponse.json({ error: "No file uploaded" }, { status: 400 });
    }

    // Validate file type
    const validTypes = [
      "application/pdf",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      "text/plain",
    ];

    if (!validTypes.includes(file.type)) {
      return NextResponse.json(
        { error: "Invalid file type. Please upload PDF, DOCX, or TXT." },
        { status: 400 },
      );
    }

    // Extract text
    const text = await extractText(file);

    // Parse CV using AI
    const aiService = getAIService();
    const result = await aiService.executeTask({
      id: crypto.randomUUID(),
      type: "cv-parsing" as AITaskType,
      complexity: "moderate",
      input: { cvText: text },
      priority: "high",
      createdAt: new Date(),
    });

    if (!result.success) {
      return NextResponse.json(
        { error: result.error?.message || "Failed to parse CV" },
        { status: 500 },
      );
    }

    // Save to Database
    const parsedData = result.data;

    // Create CV record
    const cv = await prisma.cV.create({
      data: {
        userId: (session.user as any).id,
        fileName: file.name,
        fileUrl: "pending-storage", // Placeholder for now
        fileSize: file.size,
        mimeType: file.type,
        rawText: text,
        parsedData: JSON.stringify(parsedData),
        status: "PARSED",
        processedAt: new Date(),
        // Extract some basic info for the top-level fields if available
        title: (parsedData as any).personalInfo?.fullName || "Untitled CV",
        summary: (parsedData as any).summary,
        parsedEmail: (parsedData as any).personalInfo?.email,
        parsedPhone: (parsedData as any).personalInfo?.phone,
        parsedLocation: (parsedData as any).personalInfo?.location,
        parsedLinkedIn: (parsedData as any).personalInfo?.linkedIn,
      },
    });

    return NextResponse.json({
      cvId: cv.id,
      text,
      parsed: result.data,
    });
  } catch (error) {
    console.error("CV Upload Error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 },
    );
  }
}
