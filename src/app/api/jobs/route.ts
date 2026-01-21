import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { z } from "zod";

// Schema for job creation validation
const jobSchema = z.object({
  title: z.string().min(3, "Title must be at least 3 characters"),
  description: z.string().min(10, "Description must be at least 10 characters"),
  employmentType: z.string().default("FULL_TIME"),
  experienceLevel: z.string().optional(),
  location: z.string().optional(),
  isRemote: z.boolean().default(false),
  remoteType: z.string().optional(),
  salaryMin: z.number().optional(),
  salaryMax: z.number().optional(),
  salaryCurrency: z.string().default("USD"),
  requirements: z.string().optional(),
  responsibilities: z.string().optional(),
  qualifications: z.string().optional(),
  status: z.string().default("DRAFT"),
});

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);

    if (!session || !session.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const userId = (session.user as any).id;

    // Verify user is an employer (or allow for now if role check is not strict yet)
    // For now, we'll fetch the user to get the companyId
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, role: true, companyId: true },
    });

    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    // Optional: Enforce employer role
    // if (user.role !== 'EMPLOYER') {
    //   return NextResponse.json({ error: "Only employers can post jobs" }, { status: 403 });
    // }

    const body = await req.json();
    const validatedData = jobSchema.parse(body);

    // Create unique slug
    const baseSlug = validatedData.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)+/g, "");
    const randomSuffix = Math.floor(Math.random() * 10000).toString();
    const slug = `${baseSlug}-${randomSuffix}`;

    const job = await prisma.job.create({
      data: {
        ...validatedData,
        slug,
        employerId: userId,
        companyId: user.companyId,
      },
    });

    return NextResponse.json(job, { status: 201 });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: "Validation failed", details: (error as any).errors },
        { status: 422 },
      );
    }
    console.error("Error creating job:", error);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 },
    );
  }
}

export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);

    if (!session || !session.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const userId = (session.user as any).id;
    const { searchParams } = new URL(req.url);
    const filter = searchParams.get("filter"); // 'my-jobs' or undefined

    let whereClause: any = {};

    if (filter === "my-jobs") {
      whereClause.employerId = userId;
    } else {
      // Public jobs list (published only)
      whereClause.status = "PUBLISHED";
    }

    const jobs = await prisma.job.findMany({
      where: whereClause,
      orderBy: { createdAt: "desc" },
      include: {
        company: true,
      },
    });

    return NextResponse.json(jobs);
  } catch (error) {
    console.error("Error fetching jobs:", error);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 },
    );
  }
}
