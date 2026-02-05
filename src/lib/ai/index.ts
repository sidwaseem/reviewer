/**
 * AI Module - Central Export
 *
 * Main entry point for the AI integration module of the CV Review application.
 * Provides comprehensive AI-powered features including:
 * - CV parsing and structured data extraction
 * - Skills identification and categorization
 * - CV analysis with feedback and scoring
 * - Job matching with detailed recommendations
 * - Job description generation
 */

// Types
export * from "./types";

// Prompts
export * from "./prompts";

// Utils
export * from "./utils";

// Services
export * from "./services/ai-provider.interface";
export * from "./services/openai-provider";
export * from "./services/openrouter-provider";
export * from "./services/provider-factory";
export * from "./services/ai-service";

// Re-export commonly used items at top level
export {
  // Types
  type AIProvider,
  type AIRequest,
  type AIResponse,
  type AIError,
  AIErrorType,
  type PromptTemplate,
  type ParsedCV,
  type ExtractedSkills,
  type CVAnalysis,
  type JobMatch,
  type GeneratedJobDescription,
  type AIStreamChunk,
  type StreamCallback,
  type AIStreamingRequestOptions,
  type OpenRouterConfig,
  AVAILABLE_MODELS,
} from "./types";

export {
  // Prompt builders
  buildCVParsingPrompt,
  buildSkillsExtractionPrompt,
  buildCVAnalysisPrompt,
  buildJobMatchingPrompt,
  buildJobDescriptionPrompt,

  // Prompt templates
  cvParsingPrompt,
  skillsExtractionPrompt,
  cvAnalysisPrompt,
  jobMatchingPrompt,
  jobDescriptionPrompt,

  // Utilities
  getPromptTemplate,
  listPromptIds,
  PROMPT_METADATA,
} from "./prompts";

export {
  // Response parsing
  parseAIResponse,
  extractJSON,
  validateSchema,

  // Rate limiting
  RateLimiter,
  createProviderRateLimiter,

  // Cost tracking
  CostTracker,
  createDefaultCostTracker,
  formatCost,

  // Retry logic
  withRetry,
  CircuitBreaker,
} from "./utils";

/**
 * Module version
 */
export const AI_MODULE_VERSION = "1.0.0";

/**
 * Feature availability flags
 */
export const AI_FEATURES = {
  CV_PARSING: true,
  SKILLS_EXTRACTION: true,
  CV_ANALYSIS: true,
  JOB_MATCHING: true,
  JOB_DESCRIPTION_GENERATOR: true,
  LOCAL_LLM_SUPPORT: true,
  MULTI_PROVIDER_FALLBACK: true,
} as const;

/**
 * Recommended model for each feature
 */
export const RECOMMENDED_MODELS = {
  "cv-parsing": "gemini-3-flash-preview",
  "skills-extraction": "gemini-3-flash-preview",
  "cv-analysis": "gemini-3-flash-preview",
  "job-matching": "gemini-3-flash-preview",
  "job-description": "gemini-3-flash-preview",
} as const;

/**
 * Cost-effective model alternatives
 */
export const COST_EFFECTIVE_MODELS = {
  "cv-parsing": "gemini-3-flash-preview",
  "skills-extraction": "gemini-3-flash-preview",
  "cv-analysis": "gemini-3-flash-preview",
  "job-matching": "gemini-3-flash-preview",
  "job-description": "gemini-3-flash-preview",
} as const;
