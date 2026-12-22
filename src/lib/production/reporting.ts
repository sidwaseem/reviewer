import { prisma } from "@/lib/prisma";
import { productionConfig } from "@/lib/production/config";

export interface OperationalEventInput {
  level?: "INFO" | "WARN" | "ERROR";
  category: string;
  source: string;
  operation: string;
  status: "SUCCESS" | "FAILURE" | "BLOCKED";
  message: string;
  requestId?: string | null;
  userId?: string | null;
  entityType?: string | null;
  entityId?: string | null;
  metadata?: Record<string, unknown>;
  metrics?: Record<string, unknown>;
}

function shouldSample() {
  return Math.random() <= productionConfig.reporting.sampleRate;
}

export async function trackOperationalEvent(event: OperationalEventInput) {
  if (!productionConfig.reporting.enabled || !shouldSample()) {
    return null;
  }

  try {
    return await prisma.operationalEvent.create({
      data: {
        level: event.level || "INFO",
        category: event.category,
        source: event.source,
        operation: event.operation,
        status: event.status,
        message: event.message,
        requestId: event.requestId || undefined,
        userId: event.userId || undefined,
        entityType: event.entityType || undefined,
        entityId: event.entityId || undefined,
        metadata: event.metadata ? JSON.stringify(event.metadata) : undefined,
        metrics: event.metrics ? JSON.stringify(event.metrics) : undefined,
      },
    });
  } catch (error) {
    console.error("[operational-reporting]", error);
    return null;
  }
}

export async function storeEvalRun(params: {
  suite: string;
  evaluator: string;
  status: string;
  score: number;
  passed: number;
  failed: number;
  summary: string;
  results: Record<string, unknown>;
  metadata?: Record<string, unknown>;
  target?: string;
}) {
  try {
    return await prisma.evalRun.create({
      data: {
        suite: params.suite,
        evaluator: params.evaluator,
        status: params.status,
        score: params.score,
        passed: params.passed,
        failed: params.failed,
        summary: params.summary,
        results: JSON.stringify(params.results),
        metadata: params.metadata ? JSON.stringify(params.metadata) : undefined,
        target: params.target,
      },
    });
  } catch (error) {
    console.error("[eval-reporting]", error);
    return null;
  }
}

export async function getProductionReport(windowHours = 24) {
  const windowStart = new Date(Date.now() - windowHours * 60 * 60 * 1000);

  const [events, evalRuns] = await Promise.all([
    prisma.operationalEvent.findMany({
      where: { createdAt: { gte: windowStart } },
      orderBy: { createdAt: "desc" },
      take: 200,
    }),
    prisma.evalRun.findMany({
      where: { createdAt: { gte: windowStart } },
      orderBy: { createdAt: "desc" },
      take: 50,
    }),
  ]);

  const totalEvents = events.length;
  const failedEvents = events.filter((event) => event.status !== "SUCCESS").length;
  const errorEvents = events.filter((event) => event.level === "ERROR").length;
  const eventsByOperation = events.reduce<Record<string, number>>((acc, event) => {
    acc[event.operation] = (acc[event.operation] || 0) + 1;
    return acc;
  }, {});

  const latestEval = evalRuns[0] || null;

  return {
    generatedAt: new Date().toISOString(),
    windowHours,
    overview: {
      totalEvents,
      failedEvents,
      errorEvents,
      successRate: totalEvents === 0 ? 1 : (totalEvents - failedEvents) / totalEvents,
    },
    eventsByOperation,
    latestEvents: events.slice(0, 20).map((event) => ({
      id: event.id,
      level: event.level,
      category: event.category,
      source: event.source,
      operation: event.operation,
      status: event.status,
      message: event.message,
      requestId: event.requestId,
      createdAt: event.createdAt,
    })),
    evals: {
      totalRuns: evalRuns.length,
      latest: latestEval
        ? {
            id: latestEval.id,
            suite: latestEval.suite,
            status: latestEval.status,
            score: latestEval.score,
            passed: latestEval.passed,
            failed: latestEval.failed,
            createdAt: latestEval.createdAt,
          }
        : null,
      recentRuns: evalRuns.slice(0, 10).map((run) => ({
        id: run.id,
        suite: run.suite,
        status: run.status,
        score: run.score,
        passed: run.passed,
        failed: run.failed,
        createdAt: run.createdAt,
      })),
    },
  };
}
