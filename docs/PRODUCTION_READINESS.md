# Production Readiness

This project now includes a first production-readiness layer for AI workflows:

- Guardrails for CV uploads, AI input sizes, `cvId`, and `topN`
- Structured error tracking with incident IDs written to `audit_logs`
- Operational reporting written to `operational_events`
- Eval history written to `eval_runs`
- CI and scheduled workflows for build validation, evals, and report artifacts

## Runtime features

The following routes now use production tracking and guardrails:

- `POST /api/cv/upload`
- `POST /api/cv/analyze`
- `GET /api/cv/analyze`
- `POST /api/cv/skills`
- `GET /api/cv/skills`
- `POST /api/jobs/match`
- `GET /api/jobs/match`
- `GET /api/admin/production/report`

## Environment

Copy `.env.example` and set:

- `DATABASE_URL`
- `NEXTAUTH_SECRET`
- `NEXTAUTH_URL`
- `AI_SERVICE_URL`
- `REPORTING_API_KEY` for scheduled or external report access

Useful tuning knobs:

- `GUARDRAILS_MAX_AI_INPUT_CHARS`
- `GUARDRAILS_MIN_CV_TEXT_LENGTH`
- `GUARDRAILS_MAX_MATCH_TOP_N`
- `PRODUCTION_REPORTING_SAMPLE_RATE`
- `EVALS_PASS_THRESHOLD`

## Scripts

- `npm run typecheck`
- `npm run evals`
- `npm run report:production`
- `npm run ci:production`

## Workflows

- `.github/workflows/ci.yml`
  Runs lint, typecheck, build, and evals on pushes and pull requests.

- `.github/workflows/production-report.yml`
  Runs nightly and on demand. It stores eval and report artifacts. Set `DATABASE_URL` in GitHub Actions secrets to enable database-backed reporting.

## Database migration

Apply the new Prisma migration before using production reporting:

```bash
npx prisma migrate dev
```

For deployed environments:

```bash
npx prisma migrate deploy
```
