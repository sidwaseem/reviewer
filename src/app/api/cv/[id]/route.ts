import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

interface RouteParams {
  params: Promise<{ id: string }>;
}

/**
 * GET - Retrieve a specific CV
 */
export async function GET(request: NextRequest, { params }: RouteParams) {
  try {
    const session = await getServerSession(authOptions);
    const { id } = await params;

    if (!session || !session.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const userId = (session.user as any).id;

    const cv = await prisma.cV.findUnique({
      where: { id },
      include: {
        analyses: {
          orderBy: { createdAt: "desc" },
          take: 1,
        },
        skills: {
          include: { skill: true },
        },
        experiences: {
          orderBy: { displayOrder: "asc" },
        },
        educations: {
          orderBy: { displayOrder: "asc" },
        },
        certifications: true,
      },
    });

    if (!cv) {
      return NextResponse.json({ error: "CV not found" }, { status: 404 });
    }

    // Check ownership or public access
    if (cv.userId !== userId && !cv.isPublic) {
      return NextResponse.json({ error: "Access denied" }, { status: 403 });
    }

    return NextResponse.json({ cv });
  } catch (error: any) {
    console.error("Get CV Error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

/**
 * PATCH - Update CV fields (title, summary, isPrimary, isPublic)
 */
export async function PATCH(request: NextRequest, { params }: RouteParams) {
  try {
    const session = await getServerSession(authOptions);
    const { id } = await params;

    if (!session || !session.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const userId = (session.user as any).id;
    const body = await request.json();

    // Find the CV and verify ownership
    const cv = await prisma.cV.findUnique({
      where: { id },
    });

    if (!cv) {
      return NextResponse.json({ error: "CV not found" }, { status: 404 });
    }

    if (cv.userId !== userId) {
      return NextResponse.json({ error: "Access denied" }, { status: 403 });
    }

    // Allowed fields to update
    const allowedFields = ["title", "summary", "isPrimary", "isPublic"];
    const updateData: Record<string, any> = {};

    for (const field of allowedFields) {
      if (body[field] !== undefined) {
        updateData[field] = body[field];
      }
    }

    // If setting this CV as primary, unset other CVs as primary
    if (updateData.isPrimary === true) {
      await prisma.cV.updateMany({
        where: {
          userId,
          id: { not: id },
          isPrimary: true,
        },
        data: { isPrimary: false },
      });
    }

    const updatedCV = await prisma.cV.update({
      where: { id },
      data: updateData,
    });

    return NextResponse.json({
      cv: updatedCV,
      message: "CV updated successfully",
    });
  } catch (error: any) {
    console.error("Update CV Error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

/**
 * DELETE - Soft delete a CV
 */
export async function DELETE(request: NextRequest, { params }: RouteParams) {
  try {
    const session = await getServerSession(authOptions);
    const { id } = await params;

    if (!session || !session.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const userId = (session.user as any).id;

    // Find the CV and verify ownership
    const cv = await prisma.cV.findUnique({
      where: { id },
    });

    if (!cv) {
      return NextResponse.json({ error: "CV not found" }, { status: 404 });
    }

    if (cv.userId !== userId) {
      return NextResponse.json({ error: "Access denied" }, { status: 403 });
    }

    // Soft delete - set deletedAt timestamp
    await prisma.cV.update({
      where: { id },
      data: { deletedAt: new Date() },
    });

    return NextResponse.json({
      message: "CV deleted successfully",
    });
  } catch (error: any) {
    console.error("Delete CV Error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
