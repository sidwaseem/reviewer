import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { extractText } from "@/lib/cv/parser";
import { aiServiceClient, AIServiceError } from "@/lib/ai-service";
import { cvCacheService, computeContentHash } from "@/lib/cache";
import { uploadFile, getStorageStatus } from "@/lib/storage/s3";

/**
 * POST endpoint to upload and parse a CV
 * 1. Extracts text from the uploaded file
 * 2. Saves to database
 * 3. Calls Python AI Service for analysis (optional, async)
 */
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
    const autoAnalyze = formData.get("autoAnalyze") !== "false"; // Default true
    const existingCvId = formData.get("cvId") as string | null; // For re-uploading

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
        { status: 400 }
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
          message: "CV already uploaded. Retrieved from cache.",
        });
      }
    }

    console.log(`[CV Upload] Cache MISS - processing file`);

    // Get file buffer for storage
    const fileBuffer = Buffer.from(await file.arrayBuffer());

    // Extract text from file
    const text = await extractText(file);

    if (!text || text.trim().length < 50) {
      return NextResponse.json(
        { error: "Could not extract sufficient text from the file." },
        { status: 400 }
      );
    }

    // Upload file to S3 (with local fallback)
    const storageResult = await uploadFile(fileBuffer, file.name, file.type, userId);
    if (!storageResult.success) {
      console.warn(`[CV Upload] Storage upload failed: ${storageResult.error}`);
      // Continue anyway - we still have the text content
    } else {
      console.log(`[CV Upload] File stored at ${storageResult.location}: ${storageResult.key}`);
    }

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

    // Verify user exists before creating CV
    const userExists = await prisma.user.findUnique({
      where: { id: userId },
      select: { id: true },
    });

    if (!userExists) {
      return NextResponse.json(
        { error: "User session invalid. Please log out and log back in." },
        { status: 401 }
      );
    }

    // Handle re-upload (update existing CV) or create new CV
    let cv;
    if (existingCvId) {
      // Verify the CV belongs to the user
      const existingCv = await prisma.cV.findFirst({
        where: { id: existingCvId, userId, deletedAt: null },
      });

      if (!existingCv) {
        return NextResponse.json(
          { error: "CV not found or access denied" },
          { status: 404 }
        );
      }

      // Clear existing analysis, skills, and job matches for fresh re-analysis
      await prisma.$transaction([
        prisma.analysis.deleteMany({ where: { cvId: existingCvId } }),
        prisma.cVSkill.deleteMany({ where: { cvId: existingCvId } }),
        prisma.jobMatch.deleteMany({ where: { cvId: existingCvId } }),
      ]);

      // Update existing CV with new file data
      cv = await prisma.cV.update({
        where: { id: existingCvId },
        data: {
          fileName: file.name,
          fileUrl: storageResult.success ? storageResult.url : "local-storage",
          fileSize: file.size,
          mimeType: file.type,
          contentHash,
          rawText: text,
          status: "UPLOADED",
          title: file.name.replace(/\.[^/.]+$/, ""),
          parsedData: null, // Clear parsed data
          summary: null, // Clear summary for re-generation
        },
      });

      console.log(`[CV Upload] Updated existing CV - CV ID: ${cv.id}`);
    } else {
      // Create new CV
      cv = await prisma.cV.create({
        data: {
          userId,
          fileName: file.name,
          fileUrl: storageResult.success ? storageResult.url : "local-storage",
          fileSize: file.size,
          mimeType: file.type,
          contentHash,
          rawText: text,
          status: "UPLOADED",
          title: file.name.replace(/\.[^/.]+$/, ""), // Remove extension
        },
      });

      console.log(`[CV Upload] Saved new CV to database - CV ID: ${cv.id}`);
    }

    // Optionally trigger analysis via Python AI Service
    let analysisResult = null;
    if (autoAnalyze) {
      try {
        console.log(`[CV Upload] Triggering Python AI Service analysis`);
        analysisResult = await aiServiceClient.analyzeCV(cv.id);
        console.log(`[CV Upload] Analysis complete - ATS Score: ${analysisResult.ats_score}`);
      } catch (error: any) {
        console.warn(`[CV Upload] Auto-analysis failed (CV saved): ${error.detail || error.message}`);
        // Don't fail the upload if analysis fails - CV is already saved
      }
    }

    return NextResponse.json({
      cvId: cv.id,
      text,
      status: analysisResult ? "ANALYZED" : "UPLOADED",
      analysis: analysisResult
        ? {
            ats_score: analysisResult.ats_score,
            summary: analysisResult.summary,
            skills: analysisResult.skills,
            ats_suggestions: analysisResult.ats_suggestions,
          }
        : null,
      fromCache: false,
      source: analysisResult ? "python-ai-service" : "local",
      storage: {
        location: storageResult.location,
        url: storageResult.success ? storageResult.url : null,
      },
      message: analysisResult
        ? "CV uploaded and analyzed successfully."
        : "CV uploaded successfully. Call /api/cv/analyze to analyze.",
    });
  } catch (error: any) {
    console.error("CV Upload Error:", error);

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
