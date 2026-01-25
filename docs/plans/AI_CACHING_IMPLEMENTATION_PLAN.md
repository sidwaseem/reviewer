# AI Caching Implementation Plan

## Executive Summary

This plan addresses the issue of repeated AI model usage for CV analysis, parsing, and job matching operations. By implementing database-first caching, we can reduce AI API costs by **30-50%** and significantly improve response times.

---

## Current State Analysis

### Problem Statement
- CV parsing is repeated every time a CV is uploaded (even if unchanged)
- Skills extraction runs on every request without checking existing results
- CV analysis is performed without leveraging previous analyses
- Job matching makes sequential AI calls (10 jobs = 10 API calls)
- Existing `CacheEntry` type is defined but **not implemented**

### Current AI Operations & Costs

| Operation | Tokens/Call | Est. Cost | Frequency | Caching Potential |
|-----------|-------------|-----------|-----------|-------------------|
| CV Parsing | 4,000-5,000 | $0.01-0.02 | Per upload | **HIGH** |
| Skills Extraction | 2,000-3,000 | $0.005-0.01 | Per CV | **HIGH** |
| CV Analysis | 4,500 | $0.01-0.015 | Multiple/CV | **MEDIUM** |
| Job Matching | 4,000 | $0.01 | Per CV-Job pair | **HIGH** |
| Job Description Gen | 3,000 | $0.008 | Per job | **LOW** |

### Existing Database Assets (Already Available)

```
Analysis Table         - Can store all AI analysis results (versioned)
JobMatch Table         - Already has CV-Job match storage
CVSkill Table          - Stores extracted skills with confidence
parsedData (JSON)      - CV table stores parsed data
```

---

## Implementation Plan

### Phase 1: CV Parsing Cache (Priority: CRITICAL)

**Goal:** Parse each CV only ONCE, reuse from database

#### 1.1 Add Content Hash to CV Table

```prisma
model CV {
  // Existing fields...
  contentHash    String?   @unique  // SHA-256 of file content
  parsedAt       DateTime?           // When AI parsing completed
  parsingVersion String?             // Model version used
}
```

#### 1.2 Modify Upload Route Logic

**File:** `src/app/api/cv/upload/route.ts`

```
Current Flow:
  Upload → Extract Text → AI Parse → Store

New Flow:
  Upload → Compute Hash → Check DB for Hash
    ├─ Hash EXISTS → Return cached parsedData
    └─ Hash NOT EXISTS → AI Parse → Store with Hash
```

#### 1.3 Database Query for Cache Check

```typescript
// Before calling AI
const existingCV = await prisma.cV.findFirst({
  where: {
    contentHash: computedHash,
    parsedData: { not: null }
  },
  select: { id, parsedData, skills, experiences, educations }
});

if (existingCV) {
  return existingCV; // Skip AI entirely
}
```

#### 1.4 Cache Invalidation Rules
- **Invalidate when:** User re-uploads same CV with explicit "re-parse" flag
- **TTL:** Indefinite (CV content doesn't change)
- **Version tracking:** Store model version for future re-processing

---

### Phase 2: Skills Extraction Cache (Priority: HIGH)

**Goal:** Extract skills once per CV version

#### 2.1 Use Analysis Table for Skills Cache

```typescript
// Check for existing skills extraction
const existingAnalysis = await prisma.analysis.findFirst({
  where: {
    cvId: cvId,
    type: 'SKILL_ASSESSMENT',
    isLatest: true
  }
});

if (existingAnalysis) {
  // Return skills from CVSkill table instead of AI
  const skills = await prisma.cVSkill.findMany({
    where: { cvId },
    include: { skill: true }
  });
  return formatSkillsResponse(skills);
}
```

#### 2.2 SQL Query for Skill Retrieval (No AI)

```sql
SELECT
  s.name,
  s.category,
  cs.level,
  cs.years_experience,
  cs.is_primary,
  cs.confidence
FROM cv_skills cs
JOIN skills s ON cs.skill_id = s.id
WHERE cs.cv_id = :cvId
ORDER BY cs.is_primary DESC, cs.confidence DESC;
```

#### 2.3 Cache Invalidation
- **Invalidate when:** CV is re-parsed (new parsedData)
- **TTL:** Linked to CV parsing timestamp

---

### Phase 3: CV Analysis Cache (Priority: MEDIUM)

**Goal:** Cache analysis results by CV + target role combination

#### 3.1 Cache Key Strategy

```typescript
interface AnalysisCacheKey {
  cvId: string;
  targetRole: string | null;  // null = general analysis
  analysisType: 'OVERALL_SCORE' | 'SECTION_SCORES' | 'ATS_COMPATIBILITY';
}

// Generate cache lookup
const cacheKey = `${cvId}:${targetRole || 'general'}:${analysisType}`;
```

#### 3.2 Database Check Before AI

```typescript
const cachedAnalysis = await prisma.analysis.findFirst({
  where: {
    cvId,
    type: analysisType,
    isLatest: true,
    // Only use cache if CV hasn't changed
    cv: {
      updatedAt: { lt: analysis.createdAt }
    }
  }
});

if (cachedAnalysis && !forceRefresh) {
  return cachedAnalysis;
}
```

#### 3.3 SQL Query for Dashboard Metrics (No AI)

```sql
-- Get latest analysis scores without AI
SELECT
  a.score,
  a.grade,
  a.summary,
  a.findings,
  a.recommendations,
  a.confidence
FROM analyses a
WHERE a.cv_id = :cvId
  AND a.type = 'OVERALL_SCORE'
  AND a.is_latest = true;
```

#### 3.4 Cache Invalidation
- **Invalidate when:** CV is re-parsed OR explicit refresh requested
- **TTL:** 30 days (career changes slowly)

---

### Phase 4: Job Matching Optimization (Priority: HIGH)

**Goal:** Eliminate redundant matching, use batch operations

#### 4.1 Existing Cache (Already in JobMatch Table)

```typescript
// Current code already checks this but can be optimized
const existingMatch = await prisma.jobMatch.findFirst({
  where: { cvId, jobId }
});
```

#### 4.2 Batch Query for Multiple Jobs

```sql
-- Get all existing matches for a CV in one query
SELECT
  jm.job_id,
  jm.overall_score,
  jm.skill_match,
  jm.experience_match,
  jm.education_match,
  jm.strengths,
  jm.gaps,
  j.title,
  j.company_name
FROM job_matches jm
JOIN jobs j ON jm.job_id = j.id
WHERE jm.cv_id = :cvId
ORDER BY jm.overall_score DESC
LIMIT 20;
```

#### 4.3 Smart Batch Matching

```typescript
// Instead of 10 sequential AI calls:
async function findBestMatches(cvId: string) {
  // 1. Get all jobs
  const jobs = await prisma.job.findMany({ take: 50 });

  // 2. Get existing matches in ONE query
  const existingMatches = await prisma.jobMatch.findMany({
    where: { cvId, jobId: { in: jobs.map(j => j.id) } }
  });

  // 3. Filter to only unmatchjed jobs
  const matchedJobIds = new Set(existingMatches.map(m => m.jobId));
  const unmatchedJobs = jobs.filter(j => !matchedJobIds.has(j.id));

  // 4. Batch AI call for unmatched only (if any)
  if (unmatchedJobs.length > 0) {
    const newMatches = await batchMatchCVToJobs(cvId, unmatchedJobs);
    // Store all new matches in bulk
    await prisma.jobMatch.createMany({ data: newMatches });
  }

  // 5. Return combined results from DB
  return prisma.jobMatch.findMany({
    where: { cvId },
    orderBy: { overallScore: 'desc' }
  });
}
```

#### 4.4 Cache Invalidation
- **Invalidate when:** CV is re-parsed OR job description changes
- **TTL:** 14 days (job requirements stable)

---

### Phase 5: Database-First Operations (No AI Required)

These operations can be handled entirely with SQL:

#### 5.1 Job Recommendations (SQL-Based)

```sql
-- Recommend jobs based on cached skill matches
SELECT j.*,
  COUNT(CASE WHEN cs.skill_id IN (jr.skill_id) THEN 1 END) as skill_overlap,
  COUNT(jr.skill_id) as total_required
FROM jobs j
JOIN job_requirements jr ON j.id = jr.job_id
LEFT JOIN cv_skills cs ON cs.cv_id = :cvId
GROUP BY j.id
HAVING skill_overlap > 0
ORDER BY (skill_overlap::float / total_required) DESC
LIMIT 10;
```

#### 5.2 Skill Gap Analysis (SQL-Based)

```sql
-- Find missing skills for a target job
SELECT s.name, s.category, jr.importance
FROM job_requirements jr
JOIN skills s ON jr.skill_id = s.id
WHERE jr.job_id = :jobId
  AND jr.skill_id NOT IN (
    SELECT skill_id FROM cv_skills WHERE cv_id = :cvId
  )
ORDER BY jr.importance DESC;
```

#### 5.3 CV Improvement Suggestions (SQL-Based)

```sql
-- Suggest improvements based on analysis history
SELECT
  a.type,
  a.recommendations,
  a.findings->>'weaknesses' as weaknesses
FROM analyses a
WHERE a.cv_id = :cvId
  AND a.is_latest = true
  AND a.type IN ('SECTION_SCORES', 'ATS_COMPATIBILITY');
```

---

## Implementation Architecture

### New Service Layer

```
src/lib/cache/
├── index.ts                    # Export all cache services
├── cv-cache.service.ts         # CV parsing cache logic
├── skills-cache.service.ts     # Skills extraction cache
├── analysis-cache.service.ts   # Analysis results cache
├── job-match-cache.service.ts  # Job matching cache
└── cache-invalidation.ts       # Invalidation rules
```

### Cache Service Interface

```typescript
interface CacheService<T> {
  get(key: CacheKey): Promise<T | null>;
  set(key: CacheKey, value: T): Promise<void>;
  invalidate(key: CacheKey): Promise<void>;
  invalidateByCV(cvId: string): Promise<void>;
}

interface CacheKey {
  type: 'parsing' | 'skills' | 'analysis' | 'match';
  cvId: string;
  additionalKey?: string; // jobId, targetRole, etc.
}
```

---

## Migration Strategy

### Step 1: Add Database Fields (Non-Breaking)
```prisma
// Add to CV model
contentHash    String?   @unique
parsedAt       DateTime?
```

### Step 2: Implement Cache Layer (Parallel to Existing)
- Add cache checks without removing AI calls
- Log cache hits/misses for monitoring

### Step 3: Gradual Rollout
- Enable caching per-operation with feature flags
- Monitor cost reduction and accuracy

### Step 4: Full Activation
- Remove redundant AI calls
- Set up cache warming for popular operations

---

## API Route Modifications

### Modified Routes Summary

| Route | Current | With Caching |
|-------|---------|--------------|
| `POST /api/cv/upload` | Always AI parse | Check hash → cache or AI |
| `POST /api/cv/skills` | Always AI extract | Check Analysis table first |
| `POST /api/cv/analyze` | Always AI analyze | Check for existing analysis |
| `POST /api/jobs/match` | Sequential AI calls | Batch with cache lookup |
| `GET /api/dashboard` | N/A | Pure SQL queries |

### Example: Modified Upload Route

```typescript
// src/app/api/cv/upload/route.ts
export async function POST(request: Request) {
  const file = await extractFile(request);
  const contentHash = await computeHash(file);

  // CACHE CHECK - New code
  const cached = await cvCacheService.getByHash(contentHash);
  if (cached) {
    return NextResponse.json({
      ...cached,
      fromCache: true
    });
  }

  // AI PROCESSING - Existing code (only if not cached)
  const rawText = await extractText(file);
  const parsedData = await aiService.parseCV(rawText);

  // CACHE STORE - New code
  const cv = await prisma.cV.create({
    data: {
      contentHash,
      rawText,
      parsedData,
      parsedAt: new Date()
    }
  });

  return NextResponse.json(cv);
}
```

---

## Estimated Impact

### Cost Reduction

| Operation | Current Cost/Month | With Caching | Savings |
|-----------|-------------------|--------------|---------|
| CV Parsing | $15-20 | $3-5 | 75% |
| Skills Extract | $8-12 | $2-3 | 75% |
| CV Analysis | $12-15 | $6-8 | 50% |
| Job Matching | $20-30 | $5-10 | 70% |
| **Total** | **$55-77** | **$16-26** | **60-70%** |

### Performance Improvement

| Operation | Current Latency | With Cache | Improvement |
|-----------|-----------------|------------|-------------|
| CV Parsing | 5-8s | 50-100ms | 50-80x |
| Skills Extract | 3-5s | 20-50ms | 60-100x |
| CV Analysis | 4-7s | 30-80ms | 50-90x |
| Job Matching (10) | 30-50s | 200-500ms | 60-100x |

---

## Testing Strategy

### Unit Tests
- Cache hit/miss scenarios
- Hash collision handling
- Invalidation triggers

### Integration Tests
- End-to-end upload with caching
- Concurrent cache access
- Cache consistency after updates

### Performance Tests
- Cache lookup latency
- Database query optimization
- Memory usage under load

---

## Monitoring & Observability

### Metrics to Track
- Cache hit rate per operation
- AI API cost per day/week
- Average response time (cached vs uncached)
- Cache invalidation frequency

### Logging
```typescript
logger.info('Cache lookup', {
  operation: 'cv-parsing',
  cvId,
  cacheHit: true,
  latencyMs: 45
});
```

---

## Timeline Estimate

| Phase | Scope | Dependencies |
|-------|-------|--------------|
| Phase 1 | CV Parsing Cache | Schema migration |
| Phase 2 | Skills Extraction Cache | Phase 1 |
| Phase 3 | CV Analysis Cache | Phase 1 |
| Phase 4 | Job Matching Optimization | Phases 1-3 |
| Phase 5 | SQL-Only Operations | Phases 1-4 |

---

## Risks & Mitigations

| Risk | Mitigation |
|------|------------|
| Stale cache data | Version tracking + manual invalidation option |
| Hash collisions | Use SHA-256 + file size validation |
| Cache warming overhead | Lazy population, no pre-warming |
| Database bloat | TTL-based cleanup job |

---

## Files to Modify

### New Files
- `src/lib/cache/cv-cache.service.ts`
- `src/lib/cache/skills-cache.service.ts`
- `src/lib/cache/analysis-cache.service.ts`
- `src/lib/cache/job-match-cache.service.ts`
- `src/lib/cache/index.ts`

### Modified Files
- `prisma/schema.prisma` - Add contentHash field
- `src/app/api/cv/upload/route.ts` - Add cache check
- `src/app/api/cv/skills/route.ts` - Add cache check
- `src/app/api/cv/analyze/route.ts` - Add cache check
- `src/lib/ai/services/JobMatchingService.ts` - Batch optimization
- `src/app/api/jobs/match/route.ts` - Add cache check

---

## Success Criteria

1. **70% reduction** in AI API costs within first month
2. **Sub-100ms** response times for cached operations
3. **95%+ cache hit rate** for repeat CV operations
4. Zero data inconsistencies from caching
5. No regression in analysis quality
