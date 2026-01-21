import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { z } from "zod";

const companySchema = z.object({
  name: z.string().min(2, "Company name is required"),
  description: z.string().optional(),
  industry: z.string().optional(),
  size: z.string().optional(),
  website: z.string().url().optional().or(z.literal("")),
  address: z.string().optional(),
  city: z.string().optional(),
  state: z.string().optional(),
  country: z.string().optional(),
});

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);

    if (!session || !session.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const userId = (session.user as any).id;
    const user = await prisma.user.findUnique({ where: { id: userId } });

    if (user?.companyId) {
      return NextResponse.json(
        { error: "User is already associated with a company" },
        { status: 400 }
      );
    }

    const body = await req.json();
    const validatedData = companySchema.parse(body);

    // Create unique slug
    const baseSlug = validatedData.name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)+/g, "");
    const randomSuffix = Math.floor(Math.random() * 10000).toString();
    const slug = `${baseSlug}-${randomSuffix}`;

    const company = await prisma.company.create({
      data: {
        ...validatedData,
        slug,
        employees: {
          connect: { id: userId },
        },
      },
    });

    // Update user role to EMPLOYER if not already
    await prisma.user.update({
      where: { id: userId },
      data: { role: "EMPLOYER" },
    });

    return NextResponse.json(company, { status: 201 });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: "Validation failed", details: error.flatten() },
        { status: 422 }
      );
    }
    console.error("Error creating company:", error);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 }
    );
  }
}

export async function PUT(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);

    if (!session || !session.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const userId = (session.user as any).id;
    const user = await prisma.user.findUnique({ where: { id: userId } });

    if (!user?.companyId) {
      return NextResponse.json(
        { error: "User is not associated with a company" },
        { status: 404 }
      );
    }

    const body = await req.json();
    const validatedData = companySchema.parse(body);

    const updatedCompany = await prisma.company.update({
      where: { id: user.companyId },
      data: validatedData,
    });

    return NextResponse.json(updatedCompany);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: "Validation failed", details: error.flatten() },
        { status: 422 }
      );
    }
    console.error("Error updating company:", error);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 }
    );
  }
}
