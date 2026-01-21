/**
 * CV Parsing Prompts
 *
 * Extracts structured data from uploaded CVs (PDF, DOCX, plain text)
 */

import type { PromptTemplate } from '../types/ai-types';

export const CV_PARSING_SYSTEM_PROMPT = `You are an expert CV/Resume parser. Your task is to extract structured information from CV text with high accuracy.

GUIDELINES:
1. Extract all available information, but never fabricate data
2. Use null for missing fields rather than guessing
3. Normalize data formats (dates as ISO strings, phone numbers with country codes)
4. Identify and categorize all sections even if unconventionally formatted
5. Maintain the original language for names and company names
6. Convert relative dates ("3 years ago") to approximate dates
7. Parse skills from all sections, including job descriptions

OUTPUT: Return ONLY valid JSON matching the specified schema. No explanations.`;

export const CV_PARSING_USER_PROMPT = `Parse the following CV/Resume text and extract structured data.

CV TEXT:
"""
{{cvText}}
"""

Extract all information into the following JSON structure:
{
  "personalInfo": {
    "fullName": "string - Full name of the candidate",
    "email": "string - Email address",
    "phone": "string | null - Phone number with country code if available",
    "location": "string | null - City, State/Country",
    "linkedIn": "string | null - LinkedIn profile URL",
    "portfolio": "string | null - Portfolio/personal website URL",
    "github": "string | null - GitHub profile URL"
  },
  "summary": "string | null - Professional summary or objective statement",
  "experience": [
    {
      "company": "string - Company name",
      "title": "string - Job title",
      "location": "string | null - Job location",
      "startDate": "string - Start date (YYYY-MM format)",
      "endDate": "string | null - End date (YYYY-MM format) or null if current",
      "current": "boolean - Is this the current position",
      "description": "string | null - Job description",
      "achievements": ["string - Key achievements/responsibilities"],
      "technologies": ["string - Technologies used in this role"]
    }
  ],
  "education": [
    {
      "institution": "string - School/University name",
      "degree": "string - Degree type (Bachelor's, Master's, etc.)",
      "field": "string - Field of study",
      "location": "string | null - Institution location",
      "startDate": "string | null - Start date (YYYY-MM format)",
      "endDate": "string | null - End date (YYYY-MM format)",
      "gpa": "string | null - GPA if mentioned",
      "honors": ["string - Honors, awards, or relevant coursework"]
    }
  ],
  "skills": ["string - All identified skills"],
  "certifications": [
    {
      "name": "string - Certification name",
      "issuer": "string - Issuing organization",
      "date": "string | null - Date obtained (YYYY-MM format)",
      "expiryDate": "string | null - Expiry date if applicable",
      "credentialId": "string | null - Credential ID if provided"
    }
  ],
  "languages": [
    {
      "name": "string - Language name",
      "proficiency": "string - Proficiency level (Native, Fluent, Professional, Basic)"
    }
  ],
  "projects": [
    {
      "name": "string - Project name",
      "description": "string - Project description",
      "technologies": ["string - Technologies used"],
      "url": "string | null - Project URL if available",
      "date": "string | null - Project date or timeframe"
    }
  ],
  "parseConfidence": "number - Your confidence in the parsing accuracy (0.0-1.0)"
}

Return ONLY the JSON object, no additional text.`;

export const cvParsingPrompt: PromptTemplate = {
  id: 'cv-parsing',
  name: 'CV Parsing',
  description: 'Extracts structured data from CV/Resume text',
  systemPrompt: CV_PARSING_SYSTEM_PROMPT,
  userPromptTemplate: CV_PARSING_USER_PROMPT,
  maxTokens: 4000,
  temperature: 0.1,
  outputSchema: {
    type: 'object',
    required: ['personalInfo', 'experience', 'education', 'skills', 'parseConfidence'],
    properties: {
      personalInfo: {
        type: 'object',
        required: ['fullName', 'email'],
        properties: {
          fullName: { type: 'string' },
          email: { type: 'string', format: 'email' },
          phone: { type: ['string', 'null'] },
          location: { type: ['string', 'null'] },
          linkedIn: { type: ['string', 'null'], format: 'uri' },
          portfolio: { type: ['string', 'null'], format: 'uri' },
          github: { type: ['string', 'null'], format: 'uri' }
        }
      },
      summary: { type: ['string', 'null'] },
      experience: {
        type: 'array',
        items: {
          type: 'object',
          required: ['company', 'title', 'startDate'],
          properties: {
            company: { type: 'string' },
            title: { type: 'string' },
            location: { type: ['string', 'null'] },
            startDate: { type: 'string' },
            endDate: { type: ['string', 'null'] },
            current: { type: 'boolean' },
            description: { type: ['string', 'null'] },
            achievements: { type: 'array', items: { type: 'string' } },
            technologies: { type: 'array', items: { type: 'string' } }
          }
        }
      },
      education: {
        type: 'array',
        items: {
          type: 'object',
          required: ['institution', 'degree', 'field'],
          properties: {
            institution: { type: 'string' },
            degree: { type: 'string' },
            field: { type: 'string' },
            location: { type: ['string', 'null'] },
            startDate: { type: ['string', 'null'] },
            endDate: { type: ['string', 'null'] },
            gpa: { type: ['string', 'null'] },
            honors: { type: 'array', items: { type: 'string' } }
          }
        }
      },
      skills: { type: 'array', items: { type: 'string' } },
      certifications: {
        type: 'array',
        items: {
          type: 'object',
          required: ['name', 'issuer'],
          properties: {
            name: { type: 'string' },
            issuer: { type: 'string' },
            date: { type: ['string', 'null'] },
            expiryDate: { type: ['string', 'null'] },
            credentialId: { type: ['string', 'null'] }
          }
        }
      },
      languages: {
        type: 'array',
        items: {
          type: 'object',
          required: ['name', 'proficiency'],
          properties: {
            name: { type: 'string' },
            proficiency: { type: 'string', enum: ['Native', 'Fluent', 'Professional', 'Basic'] }
          }
        }
      },
      projects: {
        type: 'array',
        items: {
          type: 'object',
          required: ['name', 'description'],
          properties: {
            name: { type: 'string' },
            description: { type: 'string' },
            technologies: { type: 'array', items: { type: 'string' } },
            url: { type: ['string', 'null'], format: 'uri' },
            date: { type: ['string', 'null'] }
          }
        }
      },
      parseConfidence: { type: 'number', minimum: 0, maximum: 1 }
    }
  },
  examples: [
    {
      input: `John Doe
john.doe@email.com | (555) 123-4567 | San Francisco, CA
LinkedIn: linkedin.com/in/johndoe | GitHub: github.com/johndoe

SUMMARY
Senior Software Engineer with 8+ years of experience in full-stack development.

EXPERIENCE
Tech Corp - Senior Software Engineer
San Francisco, CA | Jan 2020 - Present
- Led development of microservices architecture serving 1M+ users
- Reduced API latency by 40% through optimization
- Technologies: Node.js, React, PostgreSQL, AWS

EDUCATION
Stanford University - M.S. Computer Science
2015-2017

SKILLS
JavaScript, TypeScript, Python, React, Node.js, AWS, PostgreSQL`,
      output: {
        personalInfo: {
          fullName: 'John Doe',
          email: 'john.doe@email.com',
          phone: '+1 555 123 4567',
          location: 'San Francisco, CA',
          linkedIn: 'https://linkedin.com/in/johndoe',
          github: 'https://github.com/johndoe',
          portfolio: null
        },
        summary: 'Senior Software Engineer with 8+ years of experience in full-stack development.',
        experience: [
          {
            company: 'Tech Corp',
            title: 'Senior Software Engineer',
            location: 'San Francisco, CA',
            startDate: '2020-01',
            endDate: null,
            current: true,
            description: null,
            achievements: [
              'Led development of microservices architecture serving 1M+ users',
              'Reduced API latency by 40% through optimization'
            ],
            technologies: ['Node.js', 'React', 'PostgreSQL', 'AWS']
          }
        ],
        education: [
          {
            institution: 'Stanford University',
            degree: "Master's",
            field: 'Computer Science',
            location: null,
            startDate: '2015-09',
            endDate: '2017-06',
            gpa: null,
            honors: []
          }
        ],
        skills: ['JavaScript', 'TypeScript', 'Python', 'React', 'Node.js', 'AWS', 'PostgreSQL'],
        certifications: [],
        languages: [],
        projects: [],
        parseConfidence: 0.95
      }
    }
  ]
};

/**
 * Builds the CV parsing prompt with the provided CV text
 */
export function buildCVParsingPrompt(cvText: string): {
  systemPrompt: string;
  userPrompt: string;
} {
  return {
    systemPrompt: CV_PARSING_SYSTEM_PROMPT,
    userPrompt: CV_PARSING_USER_PROMPT.replace('{{cvText}}', cvText)
  };
}

/**
 * Validates parsed CV data for completeness
 */
export function validateParsedCV(data: unknown): { valid: boolean; errors: string[] } {
  const errors: string[] = [];

  if (!data || typeof data !== 'object') {
    return { valid: false, errors: ['Response is not an object'] };
  }

  const cv = data as Record<string, unknown>;

  // Check required fields
  if (!cv.personalInfo) {
    errors.push('Missing personalInfo');
  } else {
    const info = cv.personalInfo as Record<string, unknown>;
    if (!info.fullName) errors.push('Missing fullName in personalInfo');
    if (!info.email) errors.push('Missing email in personalInfo');
  }

  if (!Array.isArray(cv.experience)) {
    errors.push('Missing or invalid experience array');
  }

  if (!Array.isArray(cv.education)) {
    errors.push('Missing or invalid education array');
  }

  if (!Array.isArray(cv.skills)) {
    errors.push('Missing or invalid skills array');
  }

  if (typeof cv.parseConfidence !== 'number') {
    errors.push('Missing or invalid parseConfidence');
  }

  return {
    valid: errors.length === 0,
    errors
  };
}
