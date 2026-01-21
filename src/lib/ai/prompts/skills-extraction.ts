/**
 * Skills Extraction Prompts
 *
 * Identifies and categorizes technical and soft skills from CV data
 */

import type { PromptTemplate } from '../types/ai-types';

export const SKILLS_EXTRACTION_SYSTEM_PROMPT = `You are an expert HR technology analyst specializing in skill identification and categorization. Your task is to extract, categorize, and assess skills from CV/Resume content.

GUIDELINES:
1. Identify both explicit skills (listed) and implicit skills (derived from experience)
2. Categorize skills into technical and soft skill categories
3. Assess proficiency levels based on:
   - Years of experience mentioned
   - Level of responsibility
   - Context of usage (hobby vs professional)
   - Certifications related to the skill
4. Identify domain/industry-specific skills
5. Do not invent skills that aren't evidenced in the CV
6. Consider skill synonyms and group related skills
7. Provide confidence scores for each skill assessment

PROFICIENCY LEVELS:
- beginner: 0-1 years, basic knowledge, learning stage
- intermediate: 1-3 years, regular usage, can work independently
- advanced: 3-5 years, expert usage, can mentor others
- expert: 5+ years, thought leader level, deep expertise

OUTPUT: Return ONLY valid JSON matching the specified schema.`;

export const SKILLS_EXTRACTION_USER_PROMPT = `Analyze the following CV data and extract all skills with their categories and proficiency levels.

CV DATA:
"""
{{cvData}}
"""

Extract skills into the following JSON structure:
{
  "technical": {
    "programming": [
      {
        "name": "string - Skill name",
        "proficiency": "beginner | intermediate | advanced | expert",
        "yearsOfExperience": "number | null - Estimated years",
        "context": "string - Where/how the skill was used",
        "confidence": "number - 0.0-1.0 confidence in assessment"
      }
    ],
    "frameworks": [
      { "name": "string", "proficiency": "string", "yearsOfExperience": "number | null", "context": "string", "confidence": "number" }
    ],
    "databases": [
      { "name": "string", "proficiency": "string", "yearsOfExperience": "number | null", "context": "string", "confidence": "number" }
    ],
    "cloud": [
      { "name": "string", "proficiency": "string", "yearsOfExperience": "number | null", "context": "string", "confidence": "number" }
    ],
    "devops": [
      { "name": "string", "proficiency": "string", "yearsOfExperience": "number | null", "context": "string", "confidence": "number" }
    ],
    "tools": [
      { "name": "string", "proficiency": "string", "yearsOfExperience": "number | null", "context": "string", "confidence": "number" }
    ],
    "other": [
      { "name": "string", "proficiency": "string", "yearsOfExperience": "number | null", "context": "string", "confidence": "number" }
    ]
  },
  "soft": {
    "leadership": [
      { "name": "string", "proficiency": "string", "evidence": "string - Evidence from CV", "confidence": "number" }
    ],
    "communication": [
      { "name": "string", "proficiency": "string", "evidence": "string", "confidence": "number" }
    ],
    "problemSolving": [
      { "name": "string", "proficiency": "string", "evidence": "string", "confidence": "number" }
    ],
    "collaboration": [
      { "name": "string", "proficiency": "string", "evidence": "string", "confidence": "number" }
    ],
    "other": [
      { "name": "string", "proficiency": "string", "evidence": "string", "confidence": "number" }
    ]
  },
  "domain": [
    {
      "name": "string - Domain/industry skill",
      "industry": "string - Related industry",
      "proficiency": "string",
      "evidence": "string",
      "confidence": "number"
    }
  ],
  "certifications": [
    {
      "name": "string - Certification name",
      "relatedSkills": ["string - Skills validated by this cert"],
      "level": "string - Certification level if applicable"
    }
  ],
  "overallAssessment": {
    "experienceLevel": "junior | mid | senior | expert",
    "primaryDomain": "string - Main area of expertise",
    "secondaryDomains": ["string - Other strong areas"],
    "skillGaps": ["string - Potential areas for improvement"],
    "uniqueStrengths": ["string - Standout skills or combinations"]
  }
}

Return ONLY the JSON object, no additional text.`;

export const skillsExtractionPrompt: PromptTemplate = {
  id: 'skills-extraction',
  name: 'Skills Extraction',
  description: 'Extracts and categorizes technical and soft skills from CV data',
  systemPrompt: SKILLS_EXTRACTION_SYSTEM_PROMPT,
  userPromptTemplate: SKILLS_EXTRACTION_USER_PROMPT,
  maxTokens: 3000,
  temperature: 0.2,
  outputSchema: {
    type: 'object',
    required: ['technical', 'soft', 'domain', 'overallAssessment'],
    properties: {
      technical: {
        type: 'object',
        properties: {
          programming: { type: 'array', items: { $ref: '#/definitions/technicalSkill' } },
          frameworks: { type: 'array', items: { $ref: '#/definitions/technicalSkill' } },
          databases: { type: 'array', items: { $ref: '#/definitions/technicalSkill' } },
          cloud: { type: 'array', items: { $ref: '#/definitions/technicalSkill' } },
          devops: { type: 'array', items: { $ref: '#/definitions/technicalSkill' } },
          tools: { type: 'array', items: { $ref: '#/definitions/technicalSkill' } },
          other: { type: 'array', items: { $ref: '#/definitions/technicalSkill' } }
        }
      },
      soft: {
        type: 'object',
        properties: {
          leadership: { type: 'array', items: { $ref: '#/definitions/softSkill' } },
          communication: { type: 'array', items: { $ref: '#/definitions/softSkill' } },
          problemSolving: { type: 'array', items: { $ref: '#/definitions/softSkill' } },
          collaboration: { type: 'array', items: { $ref: '#/definitions/softSkill' } },
          other: { type: 'array', items: { $ref: '#/definitions/softSkill' } }
        }
      },
      domain: {
        type: 'array',
        items: {
          type: 'object',
          required: ['name', 'industry', 'proficiency', 'confidence'],
          properties: {
            name: { type: 'string' },
            industry: { type: 'string' },
            proficiency: { type: 'string', enum: ['beginner', 'intermediate', 'advanced', 'expert'] },
            evidence: { type: 'string' },
            confidence: { type: 'number', minimum: 0, maximum: 1 }
          }
        }
      },
      certifications: {
        type: 'array',
        items: {
          type: 'object',
          required: ['name', 'relatedSkills'],
          properties: {
            name: { type: 'string' },
            relatedSkills: { type: 'array', items: { type: 'string' } },
            level: { type: 'string' }
          }
        }
      },
      overallAssessment: {
        type: 'object',
        required: ['experienceLevel', 'primaryDomain'],
        properties: {
          experienceLevel: { type: 'string', enum: ['junior', 'mid', 'senior', 'expert'] },
          primaryDomain: { type: 'string' },
          secondaryDomains: { type: 'array', items: { type: 'string' } },
          skillGaps: { type: 'array', items: { type: 'string' } },
          uniqueStrengths: { type: 'array', items: { type: 'string' } }
        }
      }
    },
    definitions: {
      technicalSkill: {
        type: 'object',
        required: ['name', 'proficiency', 'confidence'],
        properties: {
          name: { type: 'string' },
          proficiency: { type: 'string', enum: ['beginner', 'intermediate', 'advanced', 'expert'] },
          yearsOfExperience: { type: ['number', 'null'] },
          context: { type: 'string' },
          confidence: { type: 'number', minimum: 0, maximum: 1 }
        }
      },
      softSkill: {
        type: 'object',
        required: ['name', 'proficiency', 'confidence'],
        properties: {
          name: { type: 'string' },
          proficiency: { type: 'string', enum: ['beginner', 'intermediate', 'advanced', 'expert'] },
          evidence: { type: 'string' },
          confidence: { type: 'number', minimum: 0, maximum: 1 }
        }
      }
    }
  },
  examples: []
};

/**
 * Builds the skills extraction prompt with the provided CV data
 */
export function buildSkillsExtractionPrompt(cvData: string | object): {
  systemPrompt: string;
  userPrompt: string;
} {
  const dataString = typeof cvData === 'string' ? cvData : JSON.stringify(cvData, null, 2);

  return {
    systemPrompt: SKILLS_EXTRACTION_SYSTEM_PROMPT,
    userPrompt: SKILLS_EXTRACTION_USER_PROMPT.replace('{{cvData}}', dataString)
  };
}

/**
 * Skill normalization - maps common variations to standard names
 */
export const SKILL_NORMALIZATIONS: Record<string, string> = {
  // JavaScript variations
  'js': 'JavaScript',
  'javascript': 'JavaScript',
  'es6': 'JavaScript (ES6+)',
  'ecmascript': 'JavaScript',

  // TypeScript variations
  'ts': 'TypeScript',
  'typescript': 'TypeScript',

  // React variations
  'react.js': 'React',
  'reactjs': 'React',
  'react native': 'React Native',

  // Node variations
  'node': 'Node.js',
  'nodejs': 'Node.js',
  'node.js': 'Node.js',

  // Python variations
  'python3': 'Python',
  'python 3': 'Python',

  // Database variations
  'postgres': 'PostgreSQL',
  'postgresql': 'PostgreSQL',
  'mongo': 'MongoDB',
  'mongodb': 'MongoDB',
  'mysql': 'MySQL',
  'ms sql': 'SQL Server',
  'mssql': 'SQL Server',

  // AWS variations
  'amazon web services': 'AWS',
  'aws': 'AWS',

  // Docker/K8s
  'k8s': 'Kubernetes',
  'kubernetes': 'Kubernetes',
  'docker': 'Docker',

  // CI/CD
  'github actions': 'GitHub Actions',
  'gitlab ci': 'GitLab CI/CD',
  'jenkins': 'Jenkins',
  'circleci': 'CircleCI'
};

/**
 * Normalizes a skill name to its standard form
 */
export function normalizeSkillName(skill: string): string {
  const lowerSkill = skill.toLowerCase().trim();
  return SKILL_NORMALIZATIONS[lowerSkill] || skill;
}

/**
 * Calculates overall skill strength based on extracted skills
 */
export function calculateSkillStrength(skills: {
  technical: Record<string, Array<{ proficiency: string }>>;
  soft: Record<string, Array<{ proficiency: string }>>;
}): 'junior' | 'mid' | 'senior' | 'expert' {
  const proficiencyScores: Record<string, number> = {
    beginner: 1,
    intermediate: 2,
    advanced: 3,
    expert: 4
  };

  let totalScore = 0;
  let skillCount = 0;

  // Count technical skills
  for (const category of Object.values(skills.technical)) {
    for (const skill of category) {
      totalScore += proficiencyScores[skill.proficiency] || 1;
      skillCount++;
    }
  }

  // Count soft skills (weighted lower)
  for (const category of Object.values(skills.soft)) {
    for (const skill of category) {
      totalScore += (proficiencyScores[skill.proficiency] || 1) * 0.5;
      skillCount += 0.5;
    }
  }

  if (skillCount === 0) return 'junior';

  const averageScore = totalScore / skillCount;

  if (averageScore >= 3.5) return 'expert';
  if (averageScore >= 2.5) return 'senior';
  if (averageScore >= 1.5) return 'mid';
  return 'junior';
}
