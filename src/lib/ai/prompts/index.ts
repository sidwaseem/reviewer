/**
 * AI Prompts - Central Export
 *
 * Exports all prompt templates and utilities for the CV Review application
 */

// CV Parsing
export {
  cvParsingPrompt,
  buildCVParsingPrompt,
  validateParsedCV,
  CV_PARSING_SYSTEM_PROMPT,
  CV_PARSING_USER_PROMPT
} from './cv-parsing';

// Skills Extraction
export {
  skillsExtractionPrompt,
  buildSkillsExtractionPrompt,
  normalizeSkillName,
  calculateSkillStrength,
  SKILLS_EXTRACTION_SYSTEM_PROMPT,
  SKILLS_EXTRACTION_USER_PROMPT,
  SKILL_NORMALIZATIONS
} from './skills-extraction';

// CV Analysis
export {
  cvAnalysisPrompt,
  buildCVAnalysisPrompt,
  buildQuickAnalysisPrompt,
  calculateWeightedScore,
  prioritizeImprovements,
  CV_ANALYSIS_SYSTEM_PROMPT,
  CV_ANALYSIS_USER_PROMPT,
  CV_QUICK_ANALYSIS_SYSTEM_PROMPT,
  CV_QUICK_ANALYSIS_USER_PROMPT
} from './cv-analysis';

// Job Matching
export {
  jobMatchingPrompt,
  buildJobMatchingPrompt,
  buildBatchJobMatchingPrompt,
  calculateWeightedMatchScore,
  getMatchLevel,
  JOB_MATCHING_SYSTEM_PROMPT,
  JOB_MATCHING_USER_PROMPT,
  BATCH_JOB_MATCHING_USER_PROMPT
} from './job-matching';

// Job Description Generator
export {
  jobDescriptionPrompt,
  buildJobDescriptionPrompt,
  buildQuickJobDescriptionPrompt,
  checkForBias,
  JOB_DESCRIPTION_SYSTEM_PROMPT,
  JOB_DESCRIPTION_USER_PROMPT,
  QUICK_JOB_DESCRIPTION_USER_PROMPT,
  GENDERED_WORDS,
  DEFAULT_EEO_STATEMENT,
  DEFAULT_ACCOMMODATIONS_STATEMENT
} from './job-description';

// Re-export types

/**
 * All available prompt templates
 */
import { cvParsingPrompt } from './cv-parsing';
import { skillsExtractionPrompt } from './skills-extraction';
import { cvAnalysisPrompt } from './cv-analysis';
import { jobMatchingPrompt } from './job-matching';
import { jobDescriptionPrompt } from './job-description';
import type { PromptTemplate } from '../types/ai-types';

export const ALL_PROMPTS: Record<string, PromptTemplate> = {
  'cv-parsing': cvParsingPrompt,
  'skills-extraction': skillsExtractionPrompt,
  'cv-analysis': cvAnalysisPrompt,
  'job-matching': jobMatchingPrompt,
  'job-description': jobDescriptionPrompt
};

/**
 * Get prompt template by ID
 */
export function getPromptTemplate(id: string): PromptTemplate | undefined {
  return ALL_PROMPTS[id];
}

/**
 * List all available prompt IDs
 */
export function listPromptIds(): string[] {
  return Object.keys(ALL_PROMPTS);
}

/**
 * Prompt metadata for UI display
 */
export const PROMPT_METADATA = {
  'cv-parsing': {
    name: 'CV Parsing',
    description: 'Extract structured data from CV documents',
    inputType: 'CV Text',
    avgTokens: 2500,
    recommendedProvider: 'openai'
  },
  'skills-extraction': {
    name: 'Skills Extraction',
    description: 'Identify and categorize technical and soft skills',
    inputType: 'CV Data',
    avgTokens: 2000,
    recommendedProvider: 'anthropic'
  },
  'cv-analysis': {
    name: 'CV Analysis',
    description: 'Comprehensive feedback and scoring for CVs',
    inputType: 'CV Data',
    avgTokens: 3500,
    recommendedProvider: 'openai'
  },
  'job-matching': {
    name: 'Job Matching',
    description: 'Match CVs to job opportunities',
    inputType: 'CV + Job Description',
    avgTokens: 3000,
    recommendedProvider: 'anthropic'
  },
  'job-description': {
    name: 'Job Description Generator',
    description: 'Create professional job postings',
    inputType: 'Job Requirements',
    avgTokens: 3500,
    recommendedProvider: 'openai'
  }
};
