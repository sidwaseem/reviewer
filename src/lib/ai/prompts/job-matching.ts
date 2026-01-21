/**
 * Job Matching Prompts
 *
 * Matches CVs to relevant job opportunities with detailed scoring
 */

import type { PromptTemplate } from '../types/ai-types';

export const JOB_MATCHING_SYSTEM_PROMPT = `You are an expert job matching specialist with deep knowledge of hiring requirements across industries. Your task is to analyze how well a candidate's CV matches specific job descriptions.

MATCHING PRINCIPLES:
1. Consider both required and preferred qualifications
2. Identify transferable skills that may compensate for missing requirements
3. Weight experience relevance based on recency and depth
4. Consider career trajectory and growth potential
5. Account for industry-specific terminology variations
6. Be honest about gaps while highlighting potential
7. Provide actionable insights for improving match likelihood

MATCH SCORE INTERPRETATION:
- 90-100: Exceptional Match - Candidate exceeds requirements
- 80-89: Strong Match - Meets most/all requirements
- 70-79: Good Match - Meets core requirements with minor gaps
- 60-69: Moderate Match - Has potential but needs development
- 50-59: Weak Match - Significant gaps exist
- Below 50: Poor Match - Not recommended for this role

OUTPUT: Return ONLY valid JSON matching the specified schema.`;

export const JOB_MATCHING_USER_PROMPT = `Analyze how well this CV matches the job description.

CV DATA:
"""
{{cvData}}
"""

JOB DESCRIPTION:
"""
{{jobDescription}}
"""

Provide matching analysis in the following JSON structure:
{
  "matchScore": "number - Overall match score 0-100",
  "matchLevel": "exceptional | strong | good | moderate | weak | poor",
  "summary": "string - 2-3 sentence summary of the match",
  "breakdown": {
    "skillsMatch": {
      "score": "number - 0-100",
      "matched": [
        {
          "skill": "string - Skill name",
          "required": "boolean - Is it required in job",
          "candidateLevel": "string - Candidate's proficiency",
          "requiredLevel": "string - Required proficiency",
          "gap": "string | null - Gap description if any"
        }
      ],
      "missing": [
        {
          "skill": "string - Missing skill",
          "importance": "required | preferred | nice_to_have",
          "impact": "string - Impact of this gap",
          "canLearn": "boolean - Is this learnable quickly"
        }
      ],
      "transferable": [
        {
          "candidateSkill": "string - Skill candidate has",
          "matchesRequirement": "string - Job requirement it addresses",
          "transferability": "high | medium | low"
        }
      ]
    },
    "experienceMatch": {
      "score": "number - 0-100",
      "yearsRequired": "string - Required experience",
      "yearsCandidate": "string - Candidate's experience",
      "relevantExperience": [
        {
          "role": "string - Candidate's role",
          "relevance": "high | medium | low",
          "matchingResponsibilities": ["string - Matching duties"],
          "gaps": ["string - Missing experiences"]
        }
      ],
      "industryMatch": {
        "match": "exact | related | different",
        "details": "string - Explanation"
      }
    },
    "educationMatch": {
      "score": "number - 0-100",
      "meetsRequirements": "boolean",
      "details": "string - Education comparison"
    },
    "locationMatch": {
      "score": "number - 0-100",
      "compatible": "boolean",
      "details": "string - Location/remote compatibility"
    },
    "cultureMatch": {
      "score": "number - 0-100",
      "indicators": ["string - Cultural fit indicators from CV"],
      "concerns": ["string - Potential cultural fit concerns"]
    }
  },
  "recommendation": {
    "shouldApply": "boolean",
    "confidence": "high | medium | low",
    "reasoning": "string - Why or why not to apply",
    "applicationStrategy": "string - How to approach the application"
  },
  "interviewPrep": {
    "likelyQuestions": [
      {
        "question": "string - Expected interview question",
        "why": "string - Why they'll ask this",
        "howToAnswer": "string - Suggested approach"
      }
    ],
    "areasToHighlight": ["string - Strengths to emphasize"],
    "potentialConcerns": [
      {
        "concern": "string - What interviewer might worry about",
        "howToAddress": "string - How to address it"
      }
    ]
  },
  "improvementPlan": {
    "quickWins": ["string - Immediate improvements for this application"],
    "mediumTerm": ["string - Skills to develop in 1-3 months"],
    "longTerm": ["string - Career development for better future matches"]
  }
}

Return ONLY the JSON object, no additional text.`;

export const jobMatchingPrompt: PromptTemplate = {
  id: 'job-matching',
  name: 'Job Matching',
  description: 'Matches CVs to job descriptions with detailed scoring and recommendations',
  systemPrompt: JOB_MATCHING_SYSTEM_PROMPT,
  userPromptTemplate: JOB_MATCHING_USER_PROMPT,
  maxTokens: 4000,
  temperature: 0.3,
  outputSchema: {
    type: 'object',
    required: ['matchScore', 'matchLevel', 'summary', 'breakdown', 'recommendation'],
    properties: {
      matchScore: { type: 'number', minimum: 0, maximum: 100 },
      matchLevel: {
        type: 'string',
        enum: ['exceptional', 'strong', 'good', 'moderate', 'weak', 'poor']
      },
      summary: { type: 'string' },
      breakdown: {
        type: 'object',
        required: ['skillsMatch', 'experienceMatch', 'educationMatch'],
        properties: {
          skillsMatch: {
            type: 'object',
            required: ['score', 'matched', 'missing'],
            properties: {
              score: { type: 'number', minimum: 0, maximum: 100 },
              matched: { type: 'array', items: { type: 'object' } },
              missing: { type: 'array', items: { type: 'object' } },
              transferable: { type: 'array', items: { type: 'object' } }
            }
          },
          experienceMatch: {
            type: 'object',
            required: ['score'],
            properties: {
              score: { type: 'number', minimum: 0, maximum: 100 },
              yearsRequired: { type: 'string' },
              yearsCandidate: { type: 'string' },
              relevantExperience: { type: 'array', items: { type: 'object' } },
              industryMatch: { type: 'object' }
            }
          },
          educationMatch: {
            type: 'object',
            required: ['score', 'meetsRequirements'],
            properties: {
              score: { type: 'number', minimum: 0, maximum: 100 },
              meetsRequirements: { type: 'boolean' },
              details: { type: 'string' }
            }
          },
          locationMatch: {
            type: 'object',
            properties: {
              score: { type: 'number', minimum: 0, maximum: 100 },
              compatible: { type: 'boolean' },
              details: { type: 'string' }
            }
          },
          cultureMatch: {
            type: 'object',
            properties: {
              score: { type: 'number', minimum: 0, maximum: 100 },
              indicators: { type: 'array', items: { type: 'string' } },
              concerns: { type: 'array', items: { type: 'string' } }
            }
          }
        }
      },
      recommendation: {
        type: 'object',
        required: ['shouldApply', 'confidence', 'reasoning'],
        properties: {
          shouldApply: { type: 'boolean' },
          confidence: { type: 'string', enum: ['high', 'medium', 'low'] },
          reasoning: { type: 'string' },
          applicationStrategy: { type: 'string' }
        }
      },
      interviewPrep: {
        type: 'object',
        properties: {
          likelyQuestions: { type: 'array', items: { type: 'object' } },
          areasToHighlight: { type: 'array', items: { type: 'string' } },
          potentialConcerns: { type: 'array', items: { type: 'object' } }
        }
      },
      improvementPlan: {
        type: 'object',
        properties: {
          quickWins: { type: 'array', items: { type: 'string' } },
          mediumTerm: { type: 'array', items: { type: 'string' } },
          longTerm: { type: 'array', items: { type: 'string' } }
        }
      }
    }
  },
  examples: []
};

/**
 * Builds the job matching prompt with CV data and job description
 */
export function buildJobMatchingPrompt(
  cvData: string | object,
  jobDescription: string
): {
  systemPrompt: string;
  userPrompt: string;
} {
  const dataString = typeof cvData === 'string' ? cvData : JSON.stringify(cvData, null, 2);

  return {
    systemPrompt: JOB_MATCHING_SYSTEM_PROMPT,
    userPrompt: JOB_MATCHING_USER_PROMPT
      .replace('{{cvData}}', dataString)
      .replace('{{jobDescription}}', jobDescription)
  };
}

/**
 * Batch job matching prompt for matching one CV against multiple jobs
 */
export const BATCH_JOB_MATCHING_USER_PROMPT = `Match this CV against multiple job descriptions and rank them.

CV DATA:
"""
{{cvData}}
"""

JOB DESCRIPTIONS:
{{jobDescriptions}}

Return JSON array ranked by match score:
{
  "matches": [
    {
      "jobId": "string",
      "jobTitle": "string",
      "matchScore": "number",
      "matchLevel": "string",
      "topReasons": ["string - Top 3 reasons for match"],
      "topConcerns": ["string - Top 3 concerns"],
      "quickAssessment": "string - One sentence assessment"
    }
  ],
  "bestMatch": {
    "jobId": "string",
    "reasoning": "string - Why this is the best match"
  },
  "overallRecommendation": "string - Career advice based on matches"
}`;

export function buildBatchJobMatchingPrompt(
  cvData: string | object,
  jobs: Array<{ id: string; title: string; description: string }>
): {
  systemPrompt: string;
  userPrompt: string;
} {
  const dataString = typeof cvData === 'string' ? cvData : JSON.stringify(cvData, null, 2);

  const jobDescriptionsFormatted = jobs
    .map((job, index) => `
JOB ${index + 1}:
ID: ${job.id}
Title: ${job.title}
Description: ${job.description}
---`)
    .join('\n');

  return {
    systemPrompt: JOB_MATCHING_SYSTEM_PROMPT,
    userPrompt: BATCH_JOB_MATCHING_USER_PROMPT
      .replace('{{cvData}}', dataString)
      .replace('{{jobDescriptions}}', jobDescriptionsFormatted)
  };
}

/**
 * Calculate weighted match score from breakdown
 */
export function calculateWeightedMatchScore(breakdown: {
  skillsMatch?: { score: number };
  experienceMatch?: { score: number };
  educationMatch?: { score: number };
  locationMatch?: { score: number };
  cultureMatch?: { score: number };
}): number {
  const weights = {
    skillsMatch: 0.35,
    experienceMatch: 0.30,
    educationMatch: 0.15,
    locationMatch: 0.10,
    cultureMatch: 0.10
  };

  let weightedSum = 0;
  let totalWeight = 0;

  for (const [key, weight] of Object.entries(weights)) {
    const section = breakdown[key as keyof typeof breakdown];
    if (section?.score !== undefined) {
      weightedSum += section.score * weight;
      totalWeight += weight;
    }
  }

  return totalWeight > 0 ? Math.round(weightedSum / totalWeight) : 0;
}

/**
 * Determine match level from score
 */
export function getMatchLevel(score: number): 'exceptional' | 'strong' | 'good' | 'moderate' | 'weak' | 'poor' {
  if (score >= 90) return 'exceptional';
  if (score >= 80) return 'strong';
  if (score >= 70) return 'good';
  if (score >= 60) return 'moderate';
  if (score >= 50) return 'weak';
  return 'poor';
}
