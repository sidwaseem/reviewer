/**
 * Job Description Generator Prompts
 *
 * Creates professional job postings from requirements
 */

import type { PromptTemplate } from '../types/ai-types';

export const JOB_DESCRIPTION_SYSTEM_PROMPT = `You are an expert HR content writer specializing in creating compelling, inclusive, and effective job descriptions. Your job postings attract qualified candidates while accurately representing the role.

WRITING PRINCIPLES:
1. Use clear, jargon-free language accessible to diverse candidates
2. Avoid gendered language and unconscious bias
3. Focus on outcomes and impact rather than just tasks
4. Be specific about requirements vs. nice-to-haves
5. Highlight growth opportunities and team culture
6. Include salary information when provided (promotes transparency)
7. Make the company culture and values apparent
8. Use action verbs and engaging language
9. Optimize for both human readers and job search engines

INCLUSIVITY GUIDELINES:
- Avoid masculine-coded words (ninja, rockstar, dominant, competitive)
- Avoid feminine-coded words that might discourage male applicants
- Use "you" to speak directly to candidates
- Focus on skills and outcomes, not credentials alone
- Consider alternative qualifications and diverse career paths
- Include accessibility and accommodation statements

OUTPUT: Return ONLY valid JSON matching the specified schema.`;

export const JOB_DESCRIPTION_USER_PROMPT = `Create a professional job description based on these requirements.

JOB REQUIREMENTS:
"""
{{requirements}}
"""

{{companyContext}}

Generate a complete job description in the following JSON structure:
{
  "title": "string - Optimized job title",
  "subtitle": "string | null - Optional tagline",
  "overview": "string - Engaging 2-3 paragraph overview of the role",
  "aboutRole": {
    "summary": "string - What makes this role exciting",
    "impact": "string - How this role contributes to company success",
    "teamStructure": "string - Team composition and reporting"
  },
  "responsibilities": [
    {
      "category": "string - Category name (e.g., 'Core Responsibilities', 'Leadership')",
      "items": ["string - Specific responsibility starting with action verb"]
    }
  ],
  "requirements": {
    "required": [
      {
        "category": "string - Category (e.g., 'Technical Skills', 'Experience')",
        "items": ["string - Specific requirement"]
      }
    ],
    "preferred": [
      {
        "category": "string",
        "items": ["string"]
      }
    ],
    "bonusPoints": ["string - Nice-to-have qualifications"]
  },
  "whatWeOffer": {
    "compensation": {
      "salary": "string | null - Salary range if provided",
      "equity": "string | null - Equity information if applicable",
      "bonus": "string | null - Bonus structure if applicable"
    },
    "benefits": ["string - Benefits offered"],
    "perks": ["string - Additional perks"],
    "growth": ["string - Growth and development opportunities"]
  },
  "workEnvironment": {
    "location": "string - Office location or remote policy",
    "schedule": "string - Work schedule expectations",
    "travel": "string | null - Travel requirements if any",
    "teamCulture": "string - Description of team culture"
  },
  "applicationProcess": {
    "steps": ["string - Application process steps"],
    "timeline": "string | null - Expected timeline",
    "contact": "string | null - Contact for questions"
  },
  "equalOpportunity": "string - EEO statement",
  "accommodations": "string - Accessibility accommodations statement",
  "seoKeywords": ["string - Keywords for job search optimization"],
  "inclusivityScore": {
    "score": "number - 0-100 inclusivity rating",
    "strengths": ["string - What makes this posting inclusive"],
    "improvements": ["string - Suggestions for more inclusive language"]
  },
  "formattedPosting": "string - Complete formatted job posting in markdown"
}

Return ONLY the JSON object, no additional text.`;

export const jobDescriptionPrompt: PromptTemplate = {
  id: 'job-description',
  name: 'Job Description Generator',
  description: 'Creates professional, inclusive job postings',
  systemPrompt: JOB_DESCRIPTION_SYSTEM_PROMPT,
  userPromptTemplate: JOB_DESCRIPTION_USER_PROMPT,
  maxTokens: 4500,
  temperature: 0.7,
  outputSchema: {
    type: 'object',
    required: ['title', 'overview', 'responsibilities', 'requirements', 'formattedPosting'],
    properties: {
      title: { type: 'string' },
      subtitle: { type: ['string', 'null'] },
      overview: { type: 'string' },
      aboutRole: {
        type: 'object',
        properties: {
          summary: { type: 'string' },
          impact: { type: 'string' },
          teamStructure: { type: 'string' }
        }
      },
      responsibilities: {
        type: 'array',
        items: {
          type: 'object',
          required: ['category', 'items'],
          properties: {
            category: { type: 'string' },
            items: { type: 'array', items: { type: 'string' } }
          }
        }
      },
      requirements: {
        type: 'object',
        required: ['required'],
        properties: {
          required: {
            type: 'array',
            items: {
              type: 'object',
              required: ['category', 'items'],
              properties: {
                category: { type: 'string' },
                items: { type: 'array', items: { type: 'string' } }
              }
            }
          },
          preferred: { type: 'array', items: { type: 'object' } },
          bonusPoints: { type: 'array', items: { type: 'string' } }
        }
      },
      whatWeOffer: {
        type: 'object',
        properties: {
          compensation: { type: 'object' },
          benefits: { type: 'array', items: { type: 'string' } },
          perks: { type: 'array', items: { type: 'string' } },
          growth: { type: 'array', items: { type: 'string' } }
        }
      },
      workEnvironment: {
        type: 'object',
        properties: {
          location: { type: 'string' },
          schedule: { type: 'string' },
          travel: { type: ['string', 'null'] },
          teamCulture: { type: 'string' }
        }
      },
      applicationProcess: {
        type: 'object',
        properties: {
          steps: { type: 'array', items: { type: 'string' } },
          timeline: { type: ['string', 'null'] },
          contact: { type: ['string', 'null'] }
        }
      },
      equalOpportunity: { type: 'string' },
      accommodations: { type: 'string' },
      seoKeywords: { type: 'array', items: { type: 'string' } },
      inclusivityScore: {
        type: 'object',
        properties: {
          score: { type: 'number', minimum: 0, maximum: 100 },
          strengths: { type: 'array', items: { type: 'string' } },
          improvements: { type: 'array', items: { type: 'string' } }
        }
      },
      formattedPosting: { type: 'string' }
    }
  },
  examples: []
};

/**
 * Job requirements input structure
 */
export interface JobRequirementsInput {
  title: string;
  department?: string;
  level: 'entry' | 'mid' | 'senior' | 'lead' | 'executive';
  requiredSkills: string[];
  preferredSkills?: string[];
  responsibilities: string[];
  qualifications: string[];
  experienceYears?: { min: number; max?: number };
  education?: string;
  salary?: { min: number; max: number; currency: string };
  location: string;
  remote?: 'onsite' | 'hybrid' | 'remote';
  benefits?: string[];
}

/**
 * Company context for job descriptions
 */
export interface CompanyContext {
  name: string;
  description?: string;
  industry?: string;
  size?: string;
  culture?: string[];
  values?: string[];
  website?: string;
}

/**
 * Builds the job description prompt with requirements and optional company context
 */
export function buildJobDescriptionPrompt(
  requirements: JobRequirementsInput,
  company?: CompanyContext
): {
  systemPrompt: string;
  userPrompt: string;
} {
  const requirementsString = JSON.stringify(requirements, null, 2);

  const companyContextSection = company
    ? `
COMPANY INFORMATION:
Name: ${company.name}
${company.description ? `Description: ${company.description}` : ''}
${company.industry ? `Industry: ${company.industry}` : ''}
${company.size ? `Company Size: ${company.size}` : ''}
${company.culture ? `Culture: ${company.culture.join(', ')}` : ''}
${company.values ? `Values: ${company.values.join(', ')}` : ''}
${company.website ? `Website: ${company.website}` : ''}
`
    : '';

  return {
    systemPrompt: JOB_DESCRIPTION_SYSTEM_PROMPT,
    userPrompt: JOB_DESCRIPTION_USER_PROMPT
      .replace('{{requirements}}', requirementsString)
      .replace('{{companyContext}}', companyContextSection)
  };
}

/**
 * Quick job description for simple postings
 */
export const QUICK_JOB_DESCRIPTION_USER_PROMPT = `Create a concise job description for:

Title: {{title}}
Level: {{level}}
Skills: {{skills}}
Location: {{location}}

Return JSON:
{
  "title": "string",
  "summary": "string - 2-3 sentences",
  "keyResponsibilities": ["string - Top 5 responsibilities"],
  "requirements": ["string - Top 5 requirements"],
  "formattedPosting": "string - Complete posting in markdown"
}`;

export function buildQuickJobDescriptionPrompt(
  title: string,
  level: string,
  skills: string[],
  location: string
): {
  systemPrompt: string;
  userPrompt: string;
} {
  return {
    systemPrompt: JOB_DESCRIPTION_SYSTEM_PROMPT,
    userPrompt: QUICK_JOB_DESCRIPTION_USER_PROMPT
      .replace('{{title}}', title)
      .replace('{{level}}', level)
      .replace('{{skills}}', skills.join(', '))
      .replace('{{location}}', location)
  };
}

/**
 * Bias detection words to flag in job descriptions
 */
export const GENDERED_WORDS = {
  masculine: [
    'aggressive', 'ambitious', 'analytical', 'assertive', 'autonomous',
    'challenging', 'champion', 'competitive', 'confident', 'decisive',
    'determined', 'dominant', 'driven', 'fearless', 'fight',
    'force', 'head', 'headstrong', 'hierarchical', 'hostile',
    'impulsive', 'independent', 'individual', 'intellectual', 'leader',
    'logic', 'ninja', 'objective', 'opinion', 'outspoken',
    'persist', 'principle', 'rockstar', 'self-confident', 'self-reliant',
    'self-sufficient', 'stubborn', 'superior', 'unreasonable'
  ],
  feminine: [
    'affectionate', 'child', 'cheer', 'collaborate', 'commit',
    'communal', 'compassion', 'connect', 'considerate', 'cooperate',
    'co-operate', 'depend', 'emotional', 'empathy', 'feel',
    'flatterable', 'gentle', 'honest', 'interpersonal', 'interdependent',
    'interpersonal', 'kind', 'kinship', 'loyal', 'modesty',
    'nag', 'nurtur', 'pleasant', 'polite', 'quiet',
    'responsible', 'responsive', 'sensitiv', 'submissive', 'support',
    'sympathetic', 'tender', 'together', 'trust', 'understand',
    'warm', 'whin', 'yield'
  ]
};

/**
 * Check job description for biased language
 */
export function checkForBias(text: string): {
  score: number;
  masculineWords: string[];
  feminineWords: string[];
  suggestions: string[];
} {
  const lowerText = text.toLowerCase();

  const masculineFound = GENDERED_WORDS.masculine.filter(word =>
    lowerText.includes(word.toLowerCase())
  );

  const feminineFound = GENDERED_WORDS.feminine.filter(word =>
    lowerText.includes(word.toLowerCase())
  );

  const totalBiased = masculineFound.length + feminineFound.length;
  const score = Math.max(0, 100 - (totalBiased * 5));

  const suggestions: string[] = [];

  if (masculineFound.length > feminineFound.length) {
    suggestions.push('The posting leans masculine - consider more neutral language');
  } else if (feminineFound.length > masculineFound.length) {
    suggestions.push('The posting leans feminine - consider more neutral language');
  }

  if (masculineFound.includes('ninja') || masculineFound.includes('rockstar')) {
    suggestions.push('Replace "ninja/rockstar" with specific skill descriptions');
  }

  return {
    score,
    masculineWords: masculineFound,
    feminineWords: feminineFound,
    suggestions
  };
}

/**
 * Standard EEO statement
 */
export const DEFAULT_EEO_STATEMENT = `We are an equal opportunity employer and value diversity at our company. We do not discriminate on the basis of race, religion, color, national origin, gender, sexual orientation, age, marital status, veteran status, or disability status. All qualified applicants will receive consideration for employment without regard to these characteristics.`;

/**
 * Standard accommodations statement
 */
export const DEFAULT_ACCOMMODATIONS_STATEMENT = `We are committed to providing reasonable accommodations for candidates with disabilities in our recruiting process. If you need any assistance or accommodations due to a disability, please let us know at your earliest convenience.`;
