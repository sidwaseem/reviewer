import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { createErrorResponse } from '@/lib/utils/error';
import { createNotification } from '@/lib/notifications';
import { z } from 'zod';

const createInterviewSchema = z.object({
  applicationId: z.string(),
  scheduledAt: z.string().datetime(),
  duration: z.number().min(15).max(480),
  type: z.enum(['VIDEO', 'PHONE', 'IN_PERSON']),
  location: z.string().optional(),
  meetingUrl: z.string().url().optional(),
  interviewers: z.string().optional(),
  employerNotes: z.string().optional(),
});

export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return createErrorResponse('Unauthorized', 401);
    }

    const { searchParams } = new URL(req.url);
    const status = searchParams.get('status');

    const userId = session.user.id;
    const userRole = (session.user as any).role;

    let where: any = {};

    if (userRole === 'EMPLOYER') {
      // Employers see interviews for their job applications
      where = {
        application: {
          job: {
            employerId: userId
          }
        }
      };
    } else {
      // Candidates see their own interviews
      where = {
        application: {
          userId: userId
        }
      };
    }

    if (status) {
      where.status = status;
    }

    const interviews = await prisma.interview.findMany({
      where,
      include: {
        application: {
          include: {
            job: {
              select: { title: true, company: { select: { name: true } } }
            },
            user: {
              select: { firstName: true, lastName: true, email: true }
            }
          }
        }
      },
      orderBy: { scheduledAt: 'asc' }
    });

    return NextResponse.json({ interviews });
  } catch (error) {
    return createErrorResponse(error);
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id || (session.user as any).role !== 'EMPLOYER') {
      return createErrorResponse('Unauthorized', 401);
    }

    const body = await req.json();
    const data = createInterviewSchema.parse(body);

    // Verify application belongs to employer
    const application = await prisma.application.findUnique({
      where: { id: data.applicationId },
      include: { job: true }
    });

    if (!application || application.job.employerId !== session.user.id) {
      return createErrorResponse('Application not found or unauthorized', 404);
    }

    const interview = await prisma.interview.create({
      data: {
        applicationId: data.applicationId,
        scheduledAt: data.scheduledAt,
        duration: data.duration,
        type: data.type,
        location: data.location,
        meetingUrl: data.meetingUrl,
        interviewers: data.interviewers,
        employerNotes: data.employerNotes,
        status: 'SCHEDULED'
      }
    });

    // Update application status
    await prisma.application.update({
      where: { id: data.applicationId },
      data: { status: 'INTERVIEW' }
    });

    // Send notification to candidate
    await createNotification({
      userId: application.userId,
      type: 'INTERVIEW_SCHEDULED',
      title: 'Interview Scheduled',
      message: `You have an interview scheduled for ${application.job.title} on ${new Date(data.scheduledAt).toLocaleString()}`,
      relatedType: 'Interview',
      relatedId: interview.id,
      actionUrl: `/interviews/${interview.id}`
    });

    return NextResponse.json(interview, { status: 201 });
  } catch (error) {
    return createErrorResponse(error);
  }
}
