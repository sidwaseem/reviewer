# Production Evals

- Status: PASSED
- Score: 100.0%
- Passed: 3
- Failed: 0

## cv-analysis-high-quality

- Type: cv-analysis
- Passed: yes
- Score: 100.0%
- schema: pass (response matched schema)
- summary: pass (summary should be descriptive)
- ats-score: pass (ATS score should be within 0-100)
- recommendations: pass (lower scores should include recommendations)
- skills: pass (analysis should extract at least two skills)

## cv-analysis-needs-improvement

- Type: cv-analysis
- Passed: yes
- Score: 100.0%
- schema: pass (response matched schema)
- summary: pass (summary should be descriptive)
- ats-score: pass (ATS score should be within 0-100)
- recommendations: pass (lower scores should include recommendations)
- skills: pass (analysis should extract at least two skills)

## job-match-ranked-results

- Type: job-match
- Passed: yes
- Score: 100.0%
- schema: pass (response matched schema)
- count: pass (match array length should match total_matches)
- ranking: pass (match results should be ordered by descending score)
- reasons: pass (each match should explain why it was returned)
