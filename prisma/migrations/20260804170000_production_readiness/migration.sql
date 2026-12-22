-- CreateTable
CREATE TABLE "operational_events" (
    "id" TEXT NOT NULL,
    "level" TEXT NOT NULL DEFAULT 'INFO',
    "category" TEXT NOT NULL,
    "source" TEXT NOT NULL,
    "operation" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "requestId" TEXT,
    "userId" TEXT,
    "entityType" TEXT,
    "entityId" TEXT,
    "metadata" TEXT,
    "metrics" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "operational_events_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "eval_runs" (
    "id" TEXT NOT NULL,
    "suite" TEXT NOT NULL,
    "target" TEXT,
    "evaluator" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'COMPLETED',
    "score" DOUBLE PRECISION,
    "passed" INTEGER NOT NULL DEFAULT 0,
    "failed" INTEGER NOT NULL DEFAULT 0,
    "summary" TEXT,
    "results" TEXT NOT NULL,
    "metadata" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "eval_runs_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "operational_events_createdAt_idx" ON "operational_events"("createdAt");

-- CreateIndex
CREATE INDEX "operational_events_level_idx" ON "operational_events"("level");

-- CreateIndex
CREATE INDEX "operational_events_category_idx" ON "operational_events"("category");

-- CreateIndex
CREATE INDEX "operational_events_source_idx" ON "operational_events"("source");

-- CreateIndex
CREATE INDEX "operational_events_operation_idx" ON "operational_events"("operation");

-- CreateIndex
CREATE INDEX "operational_events_status_idx" ON "operational_events"("status");

-- CreateIndex
CREATE INDEX "operational_events_requestId_idx" ON "operational_events"("requestId");

-- CreateIndex
CREATE INDEX "eval_runs_suite_idx" ON "eval_runs"("suite");

-- CreateIndex
CREATE INDEX "eval_runs_status_idx" ON "eval_runs"("status");

-- CreateIndex
CREATE INDEX "eval_runs_createdAt_idx" ON "eval_runs"("createdAt");
