import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { getAIService } from "@/lib/ai/instance";
import { JobDescriptionService } from "@/lib/ai/services/JobDescriptionService";

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);

    if (!session || !session.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const { 
      title, 
      skills, 
      experienceLevel, 
      employmentType, 
      location, 
      isRemote,
      additionalNotes
    } = body;

    if (!title) {
      return NextResponse.json({ error: "Job title is required" }, { status: 400 });
    }

    const aiService = getAIService();
    const service = new JobDescriptionService(aiService);

    const result = await service.generateJobDescription({
      title,
      skills,
      experienceLevel,
      employmentType,
      location,
      isRemote,
      additionalNotes,
      companyName: "Reviewer Demo Company" // Placeholder or fetch from user profile
    });

    return NextResponse.json(result);
  } catch (error: any) {
    console.error("Error generating job description:", error);
    return NextResponse.json(
      { error: error.message || "Internal Server Error" },
      { status: 500 }
    );
  }
}
