import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { z } from "zod";
import { createNotification } from "@/lib/notifications";

const applicationSchema = z.object({
  jobId: z.string().min(1, "Job ID is required"),
  cvId: z.string().min(1, "CV ID is required"),
  coverLetter: z.string().optional(),
});

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);

    if (!session || !session.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const userId = (session.user as any).id;
    const body = await req.json();
    const validatedData = applicationSchema.parse(body);

    // Verify CV ownership
    const cv = await prisma.cV.findUnique({
      where: { id: validatedData.cvId },
    });

    if (!cv || cv.userId !== userId) {
      return NextResponse.json(
        { error: "CV not found or unauthorized" },
        { status: 403 },
      );
    }

    // Check if already applied
    const existingApplication = await prisma.application.findUnique({
      where: {
        jobId_userId: {
          jobId: validatedData.jobId,
          userId: userId,
        },
      },
    });

    if (existingApplication) {
      return NextResponse.json(
        { error: "You have already applied to this job" },
        { status: 400 },
      );
    }

    // Create application
    const application = await prisma.application.create({
      data: {
        jobId: validatedData.jobId,
        cvId: validatedData.cvId,
        userId: userId,
        coverLetter: validatedData.coverLetter,
        status: "SUBMITTED",
      },
    });

    // Optionally: Update JobMatch status if it exists
    await prisma.jobMatch.updateMany({
      where: {
        jobId: validatedData.jobId,
        cvId: validatedData.cvId,
      },
      data: {
        status: "APPLIED",
      },
    });

    // Get job details
    const job = await prisma.job.findUnique({
      where: { id: validatedData.jobId },
      select: { employerId: true, title: true, company: { select: { name: true } } }
    });

    if (job) {
      // Notify Employer
      await createNotification({
        userId: job.employerId,
        type: "JOB_APPLICATION",
        title: "New Application Received",
        message: `You have a new application for ${job.title}`,
        relatedType: "Application",
        relatedId: application.id,
        actionUrl: `/dashboard/jobs/${validatedData.jobId}`
      });

      // Notify Applicant
      await createNotification({
        userId: userId,
        type: "APPLICATION_CONFIRMATION",
        title: "Application Submitted",
        message: `Your application for ${job.title} at ${job.company?.name || 'the company'} has been submitted successfully`,
        relatedType: "Application",
        relatedId: application.id,
        actionUrl: `/jobs/${validatedData.jobId}`
      });
    }

    return NextResponse.json(application, { status: 201 });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: "Validation failed", details: error.flatten() },
        { status: 422 },
      );
    }
    console.error("Error submitting application:", error);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 },
    );
  }
}
