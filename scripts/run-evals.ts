import fs from "node:fs";
import path from "node:path";
import { PrismaClient } from "@prisma/client";
import { z } from "zod";
import { cvAnalysisResponseSchema, jobMatchListResponseSchema } from "../src/lib/production/schemas";

const fixtureSchema = z.array(z.object({
  id: z.string(),
  type: z.enum(["cv-analysis", "job-match"]),
  input: z.unknown(),
}));

type EvalResult = {
  id: string;
  type: "cv-analysis" | "job-match";
  passed: boolean;
  score: number;
  checks: Array<{ name: string; passed: boolean; detail: string }>;
};

function scoreChecks(checks: EvalResult["checks"]) {
  const passedChecks = checks.filter((check) => check.passed).length;
  return checks.length === 0 ? 0 : passedChecks / checks.length;
}

function evaluateCvAnalysis(id: string, input: unknown): EvalResult {
  const parsed = cvAnalysisResponseSchema.safeParse(input);
  const checks: EvalResult["checks"] = [];

  checks.push({
    name: "schema",
    passed: parsed.success,
    detail: parsed.success ? "response matched schema" : parsed.error.issues[0]?.message || "invalid schema",
  });

  if (!parsed.success) {
    return { id, type: "cv-analysis", passed: false, score: 0, checks };
  }

  const value = parsed.data;
  const totalSkills =
    (value.skills?.technical.length || 0) +
    (value.skills?.soft.length || 0) +
    (value.skills?.languages.length || 0) +
    (value.skills?.tools.length || 0);

  checks.push({
    name: "summary",
    passed: Boolean(value.summary && value.summary.trim().length >= 20),
    detail: "summary should be descriptive",
  });
  checks.push({
    name: "ats-score",
    passed: typeof value.ats_score === "number" && value.ats_score >= 0 && value.ats_score <= 100,
    detail: "ATS score should be within 0-100",
  });
  checks.push({
    name: "recommendations",
    passed: value.ats_score === null || value.ats_score >= 80 || value.ats_suggestions.length > 0,
    detail: "lower scores should include recommendations",
  });
  checks.push({
    name: "skills",
    passed: totalSkills >= 2,
    detail: "analysis should extract at least two skills",
  });

  const score = scoreChecks(checks);
  return { id, type: "cv-analysis", passed: score >= 0.8, score, checks };
}

function evaluateJobMatch(id: string, input: unknown): EvalResult {
  const parsed = jobMatchListResponseSchema.safeParse(input);
  const checks: EvalResult["checks"] = [];

  checks.push({
    name: "schema",
    passed: parsed.success,
    detail: parsed.success ? "response matched schema" : parsed.error.issues[0]?.message || "invalid schema",
  });

  if (!parsed.success) {
    return { id, type: "job-match", passed: false, score: 0, checks };
  }

  const value = parsed.data;
  const sortedDescending = value.matches.every((match, index, matches) => {
    if (index === 0) {
      return true;
    }

    return matches[index - 1].match_score >= match.match_score;
  });

  checks.push({
    name: "count",
    passed: value.matches.length === value.total_matches,
    detail: "match array length should match total_matches",
  });
  checks.push({
    name: "ranking",
    passed: sortedDescending,
    detail: "match results should be ordered by descending score",
  });
  checks.push({
    name: "reasons",
    passed: value.matches.every((match) => match.match_reasons.length > 0 || match.strengths.length > 0),
    detail: "each match should explain why it was returned",
  });

  const score = scoreChecks(checks);
  return { id, type: "job-match", passed: score >= 0.8, score, checks };
}

async function persistResults(summary: {
  suite: string;
  evaluator: string;
  status: string;
  score: number;
  passed: number;
  failed: number;
  summary: string;
  results: Record<string, unknown>;
}) {
  if (!process.env.DATABASE_URL) {
    return;
  }

  const prisma = new PrismaClient();

  try {
    await prisma.evalRun.create({
      data: {
        suite: summary.suite,
        evaluator: summary.evaluator,
        status: summary.status,
        score: summary.score,
        passed: summary.passed,
        failed: summary.failed,
        summary: summary.summary,
        results: JSON.stringify(summary.results),
      },
    });
  } catch (error) {
    console.warn("Skipping eval persistence because the database is unavailable.", error);
  } finally {
    await prisma.$disconnect();
  }
}

async function main() {
  const fixturesPath = path.join(process.cwd(), "evals/fixtures/production-readiness.json");
  const artifactsDir = path.join(process.cwd(), "artifacts/evals");
  const rawFixtures = JSON.parse(fs.readFileSync(fixturesPath, "utf8"));
  const fixtures = fixtureSchema.parse(rawFixtures);
  const passThreshold = Number(process.env.EVALS_PASS_THRESHOLD || 0.8);

  const results = fixtures.map((fixture) =>
    fixture.type === "cv-analysis"
      ? evaluateCvAnalysis(fixture.id, fixture.input)
      : evaluateJobMatch(fixture.id, fixture.input),
  );

  const passed = results.filter((result) => result.passed).length;
  const failed = results.length - passed;
  const score = results.length === 0
    ? 0
    : results.reduce((sum, result) => sum + result.score, 0) / results.length;
  const status = failed === 0 && score >= passThreshold ? "PASSED" : "FAILED";
  const summaryText = `${passed}/${results.length} eval cases passed`;

  fs.mkdirSync(artifactsDir, { recursive: true });

  const payload = {
    generatedAt: new Date().toISOString(),
    suite: "production-readiness",
    status,
    score,
    passed,
    failed,
    passThreshold,
    results,
  };

  fs.writeFileSync(
    path.join(artifactsDir, "latest.json"),
    JSON.stringify(payload, null, 2),
  );

  const markdown = [
    "# Production Evals",
    "",
    `- Status: ${status}`,
    `- Score: ${(score * 100).toFixed(1)}%`,
    `- Passed: ${passed}`,
    `- Failed: ${failed}`,
    "",
    ...results.flatMap((result) => [
      `## ${result.id}`,
      "",
      `- Type: ${result.type}`,
      `- Passed: ${result.passed ? "yes" : "no"}`,
      `- Score: ${(result.score * 100).toFixed(1)}%`,
      ...result.checks.map((check) => `- ${check.name}: ${check.passed ? "pass" : "fail"} (${check.detail})`),
      "",
    ]),
  ].join("\n");

  fs.writeFileSync(path.join(artifactsDir, "latest.md"), markdown);

  await persistResults({
    suite: "production-readiness",
    evaluator: "heuristic-eval-runner",
    status,
    score,
    passed,
    failed,
    summary: summaryText,
    results: payload,
  });

  console.log(summaryText);

  if (failed > 0) {
    process.exitCode = 1;
  }
}

main().catch((error) => {
  console.error("Eval run failed", error);
  process.exit(1);
});
