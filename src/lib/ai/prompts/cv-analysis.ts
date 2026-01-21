/**
 * CV Analysis Prompts
 *
 * Provides comprehensive feedback and scoring for CVs
 */

import type { PromptTemplate } from '../types/ai-types';

export const CV_ANALYSIS_SYSTEM_PROMPT = `You are a senior career advisor and CV reviewer with expertise in hiring practices across multiple industries. Your task is to provide comprehensive, actionable feedback on CVs.

ANALYSIS PRINCIPLES:
1. Be constructive and specific - give examples of improvements
2. Consider the candidate's apparent career level and goals
3. Evaluate ATS (Applicant Tracking System) compatibility
4. Assess both content quality and presentation
5. Identify unique strengths that differentiate the candidate
6. Suggest improvements with specific examples
7. Consider industry standards and modern best practices

SCORING CRITERIA (0-100):
- 90-100: Exceptional - Ready for top-tier positions
- 80-89: Strong - Minor improvements needed
- 70-79: Good - Some areas need attention
- 60-69: Average - Several improvements recommended
- 50-59: Below Average - Significant improvements needed
- Below 50: Needs Major Work - Fundamental issues present

OUTPUT: Return ONLY valid JSON matching the specified schema.`;

export const CV_ANALYSIS_USER_PROMPT = `Analyze the following CV and provide comprehensive feedback with scores and recommendations.

CV DATA:
"""
{{cvData}}
"""

{{targetRole}}

Provide analysis in the following JSON structure:
{
  "overallScore": "number - Overall score 0-100",
  "summary": "string - Brief overall assessment (2-3 sentences)",
  "sections": {
    "formatting": {
      "score": "number - 0-100",
      "feedback": "string - Assessment of visual layout, structure, readability",
      "strengths": ["string - What's done well"],
      "improvements": [
        {
          "issue": "string - Specific issue",
          "suggestion": "string - How to fix it",
          "priority": "high | medium | low"
        }
      ]
    },
    "content": {
      "score": "number - 0-100",
      "feedback": "string - Assessment of writing quality, clarity, conciseness",
      "strengths": ["string"],
      "improvements": [
        { "issue": "string", "suggestion": "string", "priority": "string" }
      ]
    },
    "experience": {
      "score": "number - 0-100",
      "feedback": "string - Assessment of work history presentation, achievements",
      "strengths": ["string"],
      "improvements": [
        { "issue": "string", "suggestion": "string", "priority": "string" }
      ]
    },
    "skills": {
      "score": "number - 0-100",
      "feedback": "string - Assessment of skills presentation and relevance",
      "strengths": ["string"],
      "improvements": [
        { "issue": "string", "suggestion": "string", "priority": "string" }
      ]
    },
    "education": {
      "score": "number - 0-100",
      "feedback": "string - Assessment of educational background presentation",
      "strengths": ["string"],
      "improvements": [
        { "issue": "string", "suggestion": "string", "priority": "string" }
      ]
    },
    "impact": {
      "score": "number - 0-100",
      "feedback": "string - Assessment of quantified achievements and impact statements",
      "strengths": ["string"],
      "improvements": [
        { "issue": "string", "suggestion": "string", "priority": "string" }
      ]
    }
  },
  "atsCompatibility": {
    "score": "number - 0-100",
    "issues": ["string - ATS compatibility issues"],
    "recommendations": ["string - How to improve ATS compatibility"],
    "keywordAnalysis": {
      "presentKeywords": ["string - Industry keywords found"],
      "missingKeywords": ["string - Important keywords to add"],
      "overusedKeywords": ["string - Keywords used too frequently"]
    }
  },
  "competitiveAnalysis": {
    "marketPosition": "below_average | average | above_average | exceptional",
    "differentiators": ["string - What makes this CV stand out"],
    "gaps": ["string - Areas where competitors might be stronger"],
    "industryFit": {
      "bestFit": ["string - Industries/roles this CV suits best"],
      "potentialFit": ["string - Industries/roles with some adaptation"],
      "challengingFit": ["string - Industries/roles that might be difficult"]
    }
  },
  "topPriorityActions": [
    {
      "action": "string - Specific action to take",
      "impact": "string - Expected improvement from this action",
      "effort": "low | medium | high",
      "timeEstimate": "string - Estimated time to complete"
    }
  ],
  "exampleRewrites": [
    {
      "section": "string - Section name (e.g., 'Experience bullet 1')",
      "original": "string - Original text",
      "improved": "string - Improved version",
      "explanation": "string - Why this is better"
    }
  ]
}

Return ONLY the JSON object, no additional text.`;

export const cvAnalysisPrompt: PromptTemplate = {
  id: 'cv-analysis',
  name: 'CV Analysis',
  description: 'Provides comprehensive feedback and scoring for CVs',
  systemPrompt: CV_ANALYSIS_SYSTEM_PROMPT,
  userPromptTemplate: CV_ANALYSIS_USER_PROMPT,
  maxTokens: 4500,
  temperature: 0.4,
  outputSchema: {
    type: 'object',
    required: ['overallScore', 'summary', 'sections', 'atsCompatibility', 'topPriorityActions'],
    properties: {
      overallScore: { type: 'number', minimum: 0, maximum: 100 },
      summary: { type: 'string' },
      sections: {
        type: 'object',
        required: ['formatting', 'content', 'experience', 'skills', 'education', 'impact'],
        properties: {
          formatting: { $ref: '#/definitions/sectionAnalysis' },
          content: { $ref: '#/definitions/sectionAnalysis' },
          experience: { $ref: '#/definitions/sectionAnalysis' },
          skills: { $ref: '#/definitions/sectionAnalysis' },
          education: { $ref: '#/definitions/sectionAnalysis' },
          impact: { $ref: '#/definitions/sectionAnalysis' }
        }
      },
      atsCompatibility: {
        type: 'object',
        required: ['score', 'issues', 'recommendations'],
        properties: {
          score: { type: 'number', minimum: 0, maximum: 100 },
          issues: { type: 'array', items: { type: 'string' } },
          recommendations: { type: 'array', items: { type: 'string' } },
          keywordAnalysis: {
            type: 'object',
            properties: {
              presentKeywords: { type: 'array', items: { type: 'string' } },
              missingKeywords: { type: 'array', items: { type: 'string' } },
              overusedKeywords: { type: 'array', items: { type: 'string' } }
            }
          }
        }
      },
      competitiveAnalysis: {
        type: 'object',
        properties: {
          marketPosition: { type: 'string', enum: ['below_average', 'average', 'above_average', 'exceptional'] },
          differentiators: { type: 'array', items: { type: 'string' } },
          gaps: { type: 'array', items: { type: 'string' } },
          industryFit: {
            type: 'object',
            properties: {
              bestFit: { type: 'array', items: { type: 'string' } },
              potentialFit: { type: 'array', items: { type: 'string' } },
              challengingFit: { type: 'array', items: { type: 'string' } }
            }
          }
        }
      },
      topPriorityActions: {
        type: 'array',
        items: {
          type: 'object',
          required: ['action', 'impact', 'effort'],
          properties: {
            action: { type: 'string' },
            impact: { type: 'string' },
            effort: { type: 'string', enum: ['low', 'medium', 'high'] },
            timeEstimate: { type: 'string' }
          }
        }
      },
      exampleRewrites: {
        type: 'array',
        items: {
          type: 'object',
          required: ['section', 'original', 'improved', 'explanation'],
          properties: {
            section: { type: 'string' },
            original: { type: 'string' },
            improved: { type: 'string' },
            explanation: { type: 'string' }
          }
        }
      }
    },
    definitions: {
      sectionAnalysis: {
        type: 'object',
        required: ['score', 'feedback'],
        properties: {
          score: { type: 'number', minimum: 0, maximum: 100 },
          feedback: { type: 'string' },
          strengths: { type: 'array', items: { type: 'string' } },
          improvements: {
            type: 'array',
            items: {
              type: 'object',
              required: ['issue', 'suggestion', 'priority'],
              properties: {
                issue: { type: 'string' },
                suggestion: { type: 'string' },
                priority: { type: 'string', enum: ['high', 'medium', 'low'] }
              }
            }
          }
        }
      }
    }
  },
  examples: []
};

/**
 * Builds the CV analysis prompt with provided CV data and optional target role
 */
export function buildCVAnalysisPrompt(
  cvData: string | object,
  targetRole?: string
): {
  systemPrompt: string;
  userPrompt: string;
} {
  const dataString = typeof cvData === 'string' ? cvData : JSON.stringify(cvData, null, 2);

  const targetRoleSection = targetRole
    ? `TARGET ROLE: ${targetRole}\nPlease tailor your analysis and recommendations specifically for this target role.`
    : '';

  return {
    systemPrompt: CV_ANALYSIS_SYSTEM_PROMPT,
    userPrompt: CV_ANALYSIS_USER_PROMPT
      .replace('{{cvData}}', dataString)
      .replace('{{targetRole}}', targetRoleSection)
  };
}

/**
 * Quick analysis prompt for faster, less detailed feedback
 */
export const CV_QUICK_ANALYSIS_SYSTEM_PROMPT = `You are a CV reviewer providing quick, actionable feedback. Focus on the top 3-5 most impactful improvements.`;

export const CV_QUICK_ANALYSIS_USER_PROMPT = `Quickly analyze this CV and provide the top improvements:

CV:
"""
{{cvData}}
"""

Return JSON:
{
  "score": "number - Overall score 0-100",
  "topIssues": [
    {
      "issue": "string",
      "fix": "string",
      "priority": "high | medium | low"
    }
  ],
  "quickWins": ["string - Easy improvements to make immediately"]
}`;

export function buildQuickAnalysisPrompt(cvData: string | object): {
  systemPrompt: string;
  userPrompt: string;
} {
  const dataString = typeof cvData === 'string' ? cvData : JSON.stringify(cvData, null, 2);

  return {
    systemPrompt: CV_QUICK_ANALYSIS_SYSTEM_PROMPT,
    userPrompt: CV_QUICK_ANALYSIS_USER_PROMPT.replace('{{cvData}}', dataString)
  };
}

/**
 * Calculates weighted overall score from section scores
 */
export function calculateWeightedScore(sections: Record<string, { score: number }>): number {
  const weights: Record<string, number> = {
    formatting: 0.10,
    content: 0.20,
    experience: 0.30,
    skills: 0.15,
    education: 0.10,
    impact: 0.15
  };

  let weightedSum = 0;
  let totalWeight = 0;

  for (const [section, weight] of Object.entries(weights)) {
    if (sections[section]?.score !== undefined) {
      weightedSum += sections[section].score * weight;
      totalWeight += weight;
    }
  }

  return totalWeight > 0 ? Math.round(weightedSum / totalWeight) : 0;
}

/**
 * Prioritizes improvements based on impact and effort
 */
export function prioritizeImprovements(
  improvements: Array<{
    issue: string;
    suggestion: string;
    priority: 'high' | 'medium' | 'low';
    section?: string;
  }>
): Array<{
  issue: string;
  suggestion: string;
  priority: 'high' | 'medium' | 'low';
  section?: string;
  rank: number;
}> {
  const priorityOrder = { high: 3, medium: 2, low: 1 };

  return improvements
    .map((imp, index) => ({
      ...imp,
      rank: priorityOrder[imp.priority] * 100 - index
    }))
    .sort((a, b) => b.rank - a.rank);
}
