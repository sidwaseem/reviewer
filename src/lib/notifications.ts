import { prisma } from "@/lib/prisma";

export type NotificationType =
  | "NEW_MATCH"
  | "CV_ANALYZED"
  | "JOB_APPLICATION"
  | "APPLICATION_STATUS_UPDATE"
  | "CV_ANALYSIS"
  | "APPLICATION_CONFIRMATION"
  | "INTERVIEW_SCHEDULED"
  | "INTERVIEW_UPDATED"
  | "INTERVIEW_CANCELLED";

interface CreateNotificationParams {
  userId: string;
  type: NotificationType;
  title: string;
  message: string;
  relatedType?: string;
  relatedId?: string;
  actionUrl?: string;
}

export async function createNotification(params: CreateNotificationParams) {
  try {
    const notification = await prisma.notification.create({
      data: {
        userId: params.userId,
        type: params.type,
        title: params.title,
        message: params.message,
        relatedType: params.relatedType,
        relatedId: params.relatedId,
        actionUrl: params.actionUrl,
      },
    });
    return notification;
  } catch (error) {
    console.error("Failed to create notification:", error);
    // Don't throw, notifications are often fire-and-forget
    return null;
  }
}
