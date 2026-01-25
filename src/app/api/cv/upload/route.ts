import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { extractText } from "@/lib/cv/parser";
import { getAIService } from "@/lib/ai/instance";
import { AITaskType } from "@/lib/ai/types/ai-types";
import { cvCacheService, computeContentHash } from "@/lib/cache";

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);

    if (!session || !session.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const userId = (session.user as any).id;
    const formData = await request.formData();
    const file = formData.get("file") as File;
    const forceReparse = formData.get("forceReparse") === "true";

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

    // Compute content hash for deduplication
    const contentHash = await computeContentHash(file);

    // CACHE CHECK: Look for existing CV with same content hash
    if (!forceReparse) {
      const cached = await cvCacheService.getByContentHash(contentHash, userId);

      if (cached.hit && cached.data) {
        console.log(`[CV Upload] Cache HIT - contentHash: ${contentHash.substring(0, 16)}...`);
        return NextResponse.json({
          cvId: cached.data.id,
          text: cached.data.rawText,
          parsed: cached.data.parsedData,
          fromCache: true,
          cacheKey: cached.cacheKey,
          message: "CV already parsed. Retrieved from cache.",
        });
      }
    }

    console.log(`[CV Upload] Cache MISS - processing with AI`);

    // Extract text from file
    const text = await extractText(file);

    // Additional cache check: same text content
    if (!forceReparse) {
      const textCached = await cvCacheService.getByTextHash(text, userId);
      if (textCached.hit && textCached.data) {
        console.log(`[CV Upload] Text Cache HIT`);
        return NextResponse.json({
          cvId: textCached.data.id,
          text: textCached.data.rawText,
          parsed: textCached.data.parsedData,
          fromCache: true,
          cacheKey: textCached.cacheKey,
          message: "CV with identical content already exists. Retrieved from cache.",
        });
      }
    }

    // Parse CV using AI (only if not cached)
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

    const cv = await prisma.cV.create({
      data: {
        userId,
        fileName: file.name,
        fileUrl: "pending-storage",
        fileSize: file.size,
        mimeType: file.type,
        contentHash, // For deduplication
        rawText: text,
        parsedData: JSON.stringify(parsedData),
        status: "PARSED",
        processedAt: new Date(),
        parsingVersion: "gpt-4-turbo",
        title: (parsedData as any).personalInfo?.fullName || "Untitled CV",
        summary: (parsedData as any).summary,
        parsedEmail: (parsedData as any).personalInfo?.email,
        parsedPhone: (parsedData as any).personalInfo?.phone,
        parsedLocation: (parsedData as any).personalInfo?.location,
        parsedLinkedIn: (parsedData as any).personalInfo?.linkedIn,
      } as any, // Type assertion until Prisma client is regenerated
    });

    console.log(`[CV Upload] AI parsing complete - CV ID: ${cv.id}`);

    return NextResponse.json({
      cvId: cv.id,
      text,
      parsed: result.data,
      fromCache: false,
      message: "CV parsed successfully with AI.",
    });
  } catch (error) {
    console.error("CV Upload Error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 },
    );
  }
}
