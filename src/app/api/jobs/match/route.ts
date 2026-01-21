import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { getAIService } from "@/lib/ai/instance";
import { JobMatchingService } from "@/lib/ai/services/JobMatchingService";
import { prisma } from "@/lib/prisma";

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);

    if (!session || !session.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const { cvId, jobId } = body;

    if (!cvId) {
      return NextResponse.json({ error: "CV ID is required" }, { status: 400 });
    }

    const aiService = getAIService();
    const matchingService = new JobMatchingService(aiService);

    let result;

    if (jobId) {
      // Single match
      result = await matchingService.matchCVToJob(cvId, jobId);
    } else {
      // Batch match (find best jobs for CV)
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
