import type { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { productionConfig } from "@/lib/production/config";

export interface ErrorTrackingContext {
  area: string;
  request?: NextRequest;
  userId?: string | null;
  code?: string | null;
  metadata?: Record<string, unknown>;
}

export interface TrackedErrorResult {
  incidentId: string | null;
  publicMessage: string;
}

function normalizeError(error: unknown) {
  if (error instanceof Error) {
    return {
      name: error.name,
      message: error.message,
      stack: error.stack,
      code: "code" in error ? String((error as { code?: string }).code) : null,
    };
  }

  if (typeof error === "string") {
    return {
      name: "Error",
      message: error,
      stack: null,
      code: null,
    };
  }

  return {
    name: "UnknownError",
    message: "Unknown error",
    stack: null,
    code: null,
  };
}

function getRequestMetadata(request?: NextRequest) {
  if (!request) {
    return {};
  }

  return {
    method: request.method,
    path: request.nextUrl.pathname,
    requestId: request.headers.get("x-request-id"),
    userAgent: request.headers.get("user-agent"),
    forwardedFor: request.headers.get("x-forwarded-for"),
  };
}

export async function trackError(
  error: unknown,
  context: ErrorTrackingContext,
): Promise<TrackedErrorResult> {
  const normalized = normalizeError(error);
  const incidentId = crypto.randomUUID();
  const metadata = {
    ...getRequestMetadata(context.request),
    ...context.metadata,
    incidentId,
  };

  console.error(`[${context.area}]`, {
    incidentId,
    ...normalized,
    metadata,
  });

  if (productionConfig.errorTracking.enabled) {
    try {
      await prisma.auditLog.create({
        data: {
          userId: context.userId || undefined,
          action: "ERROR",
          entityType: context.area,
          entityId: incidentId,
          metadata: JSON.stringify({
            code: context.code || normalized.code,
            errorName: normalized.name,
            errorMessage: normalized.message,
            stack: normalized.stack,
            ...metadata,
          }),
          ipAddress: context.request?.headers.get("x-forwarded-for") || undefined,
          userAgent: context.request?.headers.get("user-agent") || undefined,
        },
      });
    } catch (trackingError) {
      console.error("[error-tracking]", trackingError);
    }
  }

  return {
    incidentId,
    publicMessage: productionConfig.errorTracking.exposeDetails
      ? normalized.message
      : "Internal server error",
  };
}
