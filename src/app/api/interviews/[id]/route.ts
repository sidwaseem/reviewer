import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { createErrorResponse } from '@/lib/utils/error';
import { z } from 'zod';

const updateInterviewSchema = z.object({
  scheduledAt: z.string().datetime().optional(),
  duration: z.number().min(15).max(480).optional(),
  type: z.enum(['VIDEO', 'PHONE', 'IN_PERSON']).optional(),
  location: z.string().optional(),
  meetingUrl: z.string().url().optional(),
  interviewers: z.string().optional(),
  employerNotes: z.string().optional(),
  candidateNotes: z.string().optional(),
  status: z.enum(['SCHEDULED', 'CONFIRMED', 'RESCHEDULED', 'COMPLETED', 'CANCELLED']).optional(),
});

export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return createErrorResponse('Unauthorized', 401);
    }

    const { id } = await params;
    const body = await req.json();
    const data = updateInterviewSchema.parse(body);

    const interview = await prisma.interview.findUnique({
      where: { id },
      include: { application: { include: { job: true } } }
    });

    if (!interview) {
      return createErrorResponse('Interview not found', 404);
    }

    const userId = session.user.id;
    const userRole = (session.user as any).role;

    // Check permissions
    const isEmployer = interview.application.job.employerId === userId;
    const isCandidate = interview.application.userId === userId;

    if (!isEmployer && !isCandidate) {
      return createErrorResponse('Unauthorized', 403);
    }

    // Restrict what candidates can update
    if (isCandidate) {
      const allowedUpdates = ['candidateNotes', 'status'];
      const allowedStatusUpdates = ['CONFIRMED', 'CANCELLED']; // Candidates can only confirm or cancel
      const keys = Object.keys(data);
      const hasUnauthorizedUpdates = keys.some(key => !allowedUpdates.includes(key));

      if (hasUnauthorizedUpdates) {
        return createErrorResponse(
          'Candidates can only update notes and status (CONFIRMED/CANCELLED)',
          403
        );
      }

      // Validate status updates for candidates
      if (data.status && !allowedStatusUpdates.includes(data.status)) {
        return createErrorResponse(
          'Candidates can only set status to CONFIRMED or CANCELLED',
          403
        );
      }
    }

    const updatedInterview = await prisma.interview.update({
      where: { id },
      data
    });

    return NextResponse.json(updatedInterview);
  } catch (error) {
    return createErrorResponse(error);
  }
}

export async function DELETE(
    req: NextRequest,
    { params }: { params: Promise<{ id: string }> }
  ) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id || (session.user as any).role !== 'EMPLOYER') {
      return createErrorResponse('Unauthorized', 401);
    }

    const { id } = await params;
    
    const interview = await prisma.interview.findUnique({
      where: { id },
      include: { application: { include: { job: true } } }
    });

    if (!interview) {
        return createErrorResponse('Interview not found', 404);
    }

    if (interview.application.job.employerId !== session.user.id) {
        return createErrorResponse('Unauthorized', 403);
    }

    await prisma.interview.delete({
      where: { id }
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    return createErrorResponse(error);
  }
}
