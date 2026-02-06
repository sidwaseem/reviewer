import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { extractText } from "@/lib/cv/parser";
import { uploadFile } from "@/lib/storage/s3";

const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB

const VALID_TYPES = [
  "application/pdf",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "text/plain",
];

/**
 * POST endpoint to upload a file attachment for chat
 * Extracts text and optionally stores in S3 — no Prisma write, no analysis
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

    if (!file) {
      return NextResponse.json({ error: "No file uploaded" }, { status: 400 });
    }

    if (file.size > MAX_FILE_SIZE) {
      return NextResponse.json(
        { error: "File too large. Maximum size is 10MB." },
        { status: 400 }
      );
    }

    if (!VALID_TYPES.includes(file.type)) {
      return NextResponse.json(
        { error: "Invalid file type. Please upload PDF, DOCX, or TXT." },
        { status: 400 }
      );
    }

    // Extract text from file
    const extractedText = await extractText(file);

    if (!extractedText || extractedText.trim().length < 10) {
      return NextResponse.json(
        { error: "Could not extract text from the file." },
        { status: 400 }
      );
    }

    // Upload file to S3 (storage service handles key generation)
    const fileBuffer = Buffer.from(await file.arrayBuffer());
    const storageResult = await uploadFile(fileBuffer, file.name, file.type, userId);

    // Generate a text preview (first 200 chars)
    const textPreview =
      extractedText.length > 200
        ? extractedText.substring(0, 200) + "..."
        : extractedText;

    return NextResponse.json({
      fileName: file.name,
      fileType: file.type,
      fileUrl: storageResult.success ? storageResult.url : undefined,
      extractedText,
      textPreview,
      fileSizeBytes: file.size,
    });
  } catch (error: any) {
    console.error("Chat Upload Error:", error);
    return NextResponse.json(
      { error: "Failed to process file upload" },
      { status: 500 }
    );
  }
}
