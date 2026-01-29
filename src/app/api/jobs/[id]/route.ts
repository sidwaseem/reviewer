import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { z } from "zod";

interface RouteParams {
  params: Promise<{ id: string }>;
}

// Schema for job update validation (partial schema - all fields optional)
const jobUpdateSchema = z.object({
  title: z.string().min(3, "Title must be at least 3 characters").optional(),
  description: z.string().min(10, "Description must be at least 10 characters").optional(),
  employmentType: z.string().optional(),
  experienceLevel: z.string().optional(),
  location: z.string().optional(),
  isRemote: z.boolean().optional(),
  remoteType: z.string().optional(),
  salaryMin: z.number().optional(),
  salaryMax: z.number().optional(),
  salaryCurrency: z.string().optional(),
  requirements: z.string().optional(),
  responsibilities: z.string().optional(),
  qualifications: z.string().optional(),
  status: z.enum(["DRAFT", "PUBLISHED", "CLOSED", "ARCHIVED"]).optional(),
});

/**
 * GET - Retrieve a specific job by ID
 */
export async function GET(request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params;

    const job = await prisma.job.findUnique({
      where: { id },
      include: {
        company: {
          select: {
            id: true,
            name: true,
            description: true,
            industry: true,
            size: true,
            website: true,
            logoUrl: true,
          },
        },
        employer: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
          },
        },
        _count: {
          select: {
            applications: true,
          },
        },
      },
    });

    if (!job) {
      return NextResponse.json({ error: "Job not found" }, { status: 404 });
    }

    // For published jobs, allow public access
    // For draft/closed jobs, require authentication and ownership
    if (job.status !== "PUBLISHED") {
      const session = await getServerSession(authOptions);
      if (!session || !session.user) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
      }

      const userId = (session.user as any).id;
      if (job.employerId !== userId) {
        return NextResponse.json({ error: "Access denied" }, { status: 403 });
      }
    }

    return NextResponse.json({ job });
  } catch (error: any) {
    console.error("Get Job Error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

/**
 * PUT - Update a job posting (employer only)
 */
export async function PUT(request: NextRequest, { params }: RouteParams) {
  try {
    const session = await getServerSession(authOptions);
    const { id } = await params;

    if (!session || !session.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const userId = (session.user as any).id;

    // Find the job and verify ownership
    const job = await prisma.job.findUnique({
      where: { id },
    });

    if (!job) {
      return NextResponse.json({ error: "Job not found" }, { status: 404 });
    }

    if (job.employerId !== userId) {
      return NextResponse.json({ error: "Access denied" }, { status: 403 });
    }

    const body = await request.json();
    const validatedData = jobUpdateSchema.parse(body);

    // If title changed, regenerate slug
    let updateData: any = { ...validatedData };
    if (validatedData.title && validatedData.title !== job.title) {
      const baseSlug = validatedData.title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/(^-|-$)+/g, "");
      const randomSuffix = Math.floor(Math.random() * 10000).toString();
      updateData.slug = `${baseSlug}-${randomSuffix}`;
    }

    const updatedJob = await prisma.job.update({
      where: { id },
      data: updateData,
      include: {
        company: true,
      },
    });

    return NextResponse.json({
      job: updatedJob,
      message: "Job updated successfully",
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: "Validation failed", details: error.flatten() },
        { status: 422 }
      );
    }
    console.error("Update Job Error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

/**
 * PATCH - Partial update of job fields (employer only)
 */
export async function PATCH(request: NextRequest, { params }: RouteParams) {
  try {
    const session = await getServerSession(authOptions);
    const { id } = await params;

    if (!session || !session.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const userId = (session.user as any).id;

    // Find the job and verify ownership
    const job = await prisma.job.findUnique({
      where: { id },
    });

    if (!job) {
      return NextResponse.json({ error: "Job not found" }, { status: 404 });
    }

    if (job.employerId !== userId) {
      return NextResponse.json({ error: "Access denied" }, { status: 403 });
    }

    const body = await request.json();

    // For PATCH, only update provided fields
    const allowedFields = [
      "title",
      "description",
      "employmentType",
      "experienceLevel",
      "location",
      "isRemote",
      "remoteType",
      "salaryMin",
      "salaryMax",
      "salaryCurrency",
      "requirements",
      "responsibilities",
      "qualifications",
      "status",
    ];

    const updateData: Record<string, any> = {};
    for (const field of allowedFields) {
      if (body[field] !== undefined) {
        updateData[field] = body[field];
      }
    }

    // If title changed, regenerate slug
    if (updateData.title && updateData.title !== job.title) {
      const baseSlug = updateData.title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/(^-|-$)+/g, "");
      const randomSuffix = Math.floor(Math.random() * 10000).toString();
      updateData.slug = `${baseSlug}-${randomSuffix}`;
    }

    const updatedJob = await prisma.job.update({
      where: { id },
      data: updateData,
      include: {
        company: true,
      },
    });

    return NextResponse.json({
      job: updatedJob,
      message: "Job updated successfully",
    });
  } catch (error) {
    console.error("Patch Job Error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

/**
 * DELETE - Soft delete a job posting (employer only)
 * Sets status to ARCHIVED instead of hard delete to preserve application history
 */
export async function DELETE(request: NextRequest, { params }: RouteParams) {
  try {
    const session = await getServerSession(authOptions);
    const { id } = await params;

    if (!session || !session.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const userId = (session.user as any).id;

    // Find the job and verify ownership
    const job = await prisma.job.findUnique({
      where: { id },
      include: {
        _count: {
          select: {
            applications: true,
          },
        },
      },
    });

    if (!job) {
      return NextResponse.json({ error: "Job not found" }, { status: 404 });
    }

    if (job.employerId !== userId) {
      return NextResponse.json({ error: "Access denied" }, { status: 403 });
    }

    // Soft delete: Set status to ARCHIVED to preserve application history
    // If you want hard delete, check if there are applications first
    if (job._count.applications > 0) {
      // Soft delete if there are applications
      await prisma.job.update({
        where: { id },
        data: {
          status: "ARCHIVED",
          deletedAt: new Date(),
        },
      });

      return NextResponse.json({
        message: "Job archived successfully (applications preserved)",
        archived: true,
      });
    } else {
      // Hard delete if no applications
      await prisma.job.delete({
        where: { id },
      });

      return NextResponse.json({
        message: "Job deleted successfully",
        archived: false,
      });
    }
  } catch (error: any) {
    console.error("Delete Job Error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
