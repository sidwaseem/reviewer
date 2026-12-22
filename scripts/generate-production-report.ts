import fs from "node:fs";
import path from "node:path";
import { PrismaClient } from "@prisma/client";

async function main() {
  if (!process.env.DATABASE_URL) {
    throw new Error("DATABASE_URL is required to generate a production report.");
  }

  const prisma = new PrismaClient();
  const windowHours = Number(process.env.PRODUCTION_REPORT_WINDOW_HOURS || 24);
  const windowStart = new Date(Date.now() - windowHours * 60 * 60 * 1000);

  try {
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

    const outputDir = path.join(process.cwd(), "artifacts/reports");
    fs.mkdirSync(outputDir, { recursive: true });

    const totalEvents = events.length;
    const failedEvents = events.filter((event) => event.status !== "SUCCESS").length;
    const errorEvents = events.filter((event) => event.level === "ERROR").length;
    const successRate = totalEvents === 0 ? 1 : (totalEvents - failedEvents) / totalEvents;
    const latestEval = evalRuns[0] || null;

    const payload = {
      generatedAt: new Date().toISOString(),
      windowHours,
      overview: {
        totalEvents,
        failedEvents,
        errorEvents,
        successRate,
      },
      latestEval,
      latestEvents: events.slice(0, 20),
    };

    fs.writeFileSync(
      path.join(outputDir, "production-report.json"),
      JSON.stringify(payload, null, 2),
    );

    const markdown = [
      "# Production Report",
      "",
      `- Window: last ${windowHours} hours`,
      `- Total events: ${totalEvents}`,
      `- Failed or blocked events: ${failedEvents}`,
      `- Error events: ${errorEvents}`,
      `- Success rate: ${(successRate * 100).toFixed(1)}%`,
      latestEval
        ? `- Latest eval: ${latestEval.suite} (${latestEval.status}, ${(Number(latestEval.score || 0) * 100).toFixed(1)}%)`
        : "- Latest eval: none",
      "",
      "## Recent Events",
      "",
      ...events.slice(0, 20).map((event) =>
        `- ${event.createdAt.toISOString()} | ${event.level} | ${event.operation} | ${event.status} | ${event.message}`,
      ),
      "",
    ].join("\n");

    fs.writeFileSync(path.join(outputDir, "production-report.md"), markdown);
    console.log("Production report written to artifacts/reports");
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error) => {
  console.error("Failed to generate production report", error);
  process.exit(1);
});
