import { NextRequest, NextResponse } from "next/server";
import { AppError } from "@/lib/utils/errors";
import { trackError } from "@/lib/production/error-tracking";
import { trackOperationalEvent } from "@/lib/production/reporting";

export interface RouteContext {
  operation: string;
  requestId: string;
  userId?: string | null;
  entityType?: string | null;
  entityId?: string | null;
  startedAt: number;
}

export function createRouteContext(
  operation: string,
  requestId?: string | null,
): RouteContext {
  return {
    operation,
    requestId: requestId || crypto.randomUUID(),
    startedAt: Date.now(),
  };
}

export async function recordRouteSuccess(
  context: RouteContext,
  message: string,
  metadata?: Record<string, unknown>,
) {
  const durationMs = Date.now() - context.startedAt;
  await trackOperationalEvent({
    category: "api",
    source: "nextjs",
    operation: context.operation,
    status: "SUCCESS",
    message,
    requestId: context.requestId,
    userId: context.userId,
    entityType: context.entityType,
    entityId: context.entityId,
    metadata,
    metrics: { durationMs },
  });
}

export async function recordGuardrailBlock(
  context: RouteContext,
  message: string,
  metadata?: Record<string, unknown>,
) {
  const durationMs = Date.now() - context.startedAt;
  await trackOperationalEvent({
    level: "WARN",
    category: "guardrail",
    source: "nextjs",
    operation: context.operation,
    status: "BLOCKED",
    message,
    requestId: context.requestId,
    userId: context.userId,
    entityType: context.entityType,
    entityId: context.entityId,
    metadata,
    metrics: { durationMs },
  });
}

export async function createTrackedErrorResponse(
  error: unknown,
  request: NextRequest,
  context: RouteContext,
  fallbackMessage = "Internal server error",
) {
  const status =
    error instanceof AppError && error.statusCode ? error.statusCode : 500;

  const tracked = await trackError(error, {
    area: context.operation,
    request,
    userId: context.userId,
    code: error instanceof AppError ? error.code : null,
    metadata: {
      requestId: context.requestId,
      entityType: context.entityType,
      entityId: context.entityId,
    },
  });

  await trackOperationalEvent({
    level: status >= 500 ? "ERROR" : "WARN",
    category: error instanceof AppError ? "guardrail" : "api",
    source: "nextjs",
    operation: context.operation,
    status: status >= 500 ? "FAILURE" : "BLOCKED",
    message: error instanceof Error ? error.message : fallbackMessage,
    requestId: context.requestId,
    userId: context.userId,
    entityType: context.entityType,
    entityId: context.entityId,
    metadata: {
      incidentId: tracked.incidentId,
      status,
    },
    metrics: {
      durationMs: Date.now() - context.startedAt,
    },
  });

  return NextResponse.json(
    {
      error: error instanceof AppError ? error.message : tracked.publicMessage,
      code: error instanceof AppError ? error.code : undefined,
      incidentId: tracked.incidentId,
    },
    { status },
  );
}
