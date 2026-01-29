/**
 * AI Types - Core type definitions for AI services
 */

/**
 * Supported AI providers
 */
export type AIProvider = "openai" | "anthropic" | "local" | "google";

/**
 * AI model identifiers
 */
export interface AIModel {
  provider: AIProvider;
  modelId: string;
  displayName: string;
  contextWindow: number;
  costPer1kInput: number;
  costPer1kOutput: number;
  capabilities: ModelCapability[];
}

export type ModelCapability =
  | "text-generation"
  | "structured-output"
  | "function-calling"
  | "vision"
  | "code-generation";

/**
 * Available models configuration
 */
export const AVAILABLE_MODELS: Record<string, AIModel> = {
  default: {
    provider: "google",
    modelId: "gemini-2.0-flash",
    displayName: "Gemini 2.0 Flash",
    contextWindow: 1048576,
    costPer1kInput: 0,
    costPer1kOutput: 0,
    capabilities: [
      "text-generation",
      "structured-output",
      "function-calling",
      "vision",
      "code-generation",
    ],
  },
  "gemini-2.0-flash": {
    provider: "google",
    modelId: "gemini-2.0-flash",
    displayName: "Gemini 2.0 Flash",
    contextWindow: 1048576,
    costPer1kInput: 0,
    costPer1kOutput: 0,
    capabilities: [
      "text-generation",
      "structured-output",
      "function-calling",
      "vision",
      "code-generation",
    ],
  },
  "gemini-1.5-pro": {
    provider: "google",
    modelId: "gemini-1.5-pro",
    displayName: "Gemini 1.5 Pro",
    contextWindow: 2097152,
    costPer1kInput: 0,
    costPer1kOutput: 0,
    capabilities: [
      "text-generation",
      "structured-output",
      "function-calling",
      "vision",
      "code-generation",
    ],
  },
  "gpt-4-turbo": {
    provider: "openai",
    modelId: "gpt-4-turbo-preview",
    displayName: "GPT-4 Turbo",
    contextWindow: 128000,
    costPer1kInput: 0.01,
    costPer1kOutput: 0.03,
    capabilities: [
      "text-generation",
      "structured-output",
      "function-calling",
      "vision",
      "code-generation",
    ],
  },
  "gpt-4o": {
    provider: "openai",
    modelId: "gpt-4o",
    displayName: "GPT-4o",
    contextWindow: 128000,
    costPer1kInput: 0.005,
    costPer1kOutput: 0.015,
    capabilities: [
      "text-generation",
      "structured-output",
      "function-calling",
      "vision",
      "code-generation",
    ],
  },
  "gpt-3.5-turbo": {
    provider: "openai",
    modelId: "gpt-3.5-turbo",
    displayName: "GPT-3.5 Turbo",
    contextWindow: 16385,
    costPer1kInput: 0.0005,
    costPer1kOutput: 0.0015,
    capabilities: ["text-generation", "structured-output", "function-calling"],
  },
  "claude-3-5-sonnet": {
    provider: "anthropic",
    modelId: "claude-3-5-sonnet-20241022",
    displayName: "Claude 3.5 Sonnet",
    contextWindow: 200000,
    costPer1kInput: 0.003,
    costPer1kOutput: 0.015,
    capabilities: [
      "text-generation",
      "structured-output",
      "vision",
      "code-generation",
    ],
  },
  "claude-3-haiku": {
    provider: "anthropic",
    modelId: "claude-3-haiku-20240307",
    displayName: "Claude 3 Haiku",
    contextWindow: 200000,
    costPer1kInput: 0.00025,
    costPer1kOutput: 0.00125,
    capabilities: ["text-generation", "structured-output"],
  },
  "llama3-8b": {
    provider: "local",
    modelId: "llama3:8b",
    displayName: "Llama 3 8B (Local)",
    contextWindow: 8192,
    costPer1kInput: 0,
    costPer1kOutput: 0,
    capabilities: ["text-generation"],
  },
};

/**
 * Prompt template structure
 */
export interface PromptTemplate {
  id: string;
  name: string;
  description: string;
  systemPrompt: string;
  userPromptTemplate: string;
  maxTokens: number;
  temperature: number;
  outputSchema: JSONSchema;
  examples?: PromptExample[];
}

export interface PromptExample {
  input: string | object;
  output: object;
}

/**
 * JSON Schema type (simplified)
 */
export interface JSONSchema {
  type?: string | string[];
  required?: string[];
  properties?: Record<string, JSONSchema>;
  items?: JSONSchema;
  enum?: string[];
  minimum?: number;
  maximum?: number;
  format?: string;
  definitions?: Record<string, JSONSchema>;
  $ref?: string;
}

/**
 * AI Request configuration
 */
export interface AIRequest {
  promptId: string;
  input: Record<string, unknown>;
  options?: AIRequestOptions;
}

export interface AIRequestOptions {
  provider?: AIProvider;
  model?: string;
  maxTokens?: number;
  temperature?: number;
  timeout?: number;
  retries?: number;
  skipCache?: boolean;
}

/**
 * AI Response structure
 */
export interface AIResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: AIError;
  metadata: AIResponseMetadata;
}

export interface AIResponseMetadata {
  requestId: string;
  provider: AIProvider;
  model: string;
  inputTokens: number;
  outputTokens: number;
  totalTokens: number;
  latencyMs: number;
  cost: number;
  cached: boolean;
  retries: number;
}

/**
 * AI Error types
 */
export interface AIError {
  type: AIErrorType;
  message: string;
  code?: string;
  retryable: boolean;
  provider?: AIProvider;
  originalError?: unknown;
}

export enum AIErrorType {
  RATE_LIMIT = "RATE_LIMIT",
  QUOTA_EXCEEDED = "QUOTA_EXCEEDED",
  INVALID_RESPONSE = "INVALID_RESPONSE",
  NETWORK_ERROR = "NETWORK_ERROR",
  TIMEOUT = "TIMEOUT",
  CONTENT_FILTER = "CONTENT_FILTER",
  MODEL_UNAVAILABLE = "MODEL_UNAVAILABLE",
  PARSING_ERROR = "PARSING_ERROR",
  VALIDATION_ERROR = "VALIDATION_ERROR",
  AUTHENTICATION_ERROR = "AUTHENTICATION_ERROR",
  UNKNOWN = "UNKNOWN",
}

/**
 * Rate limit status
 */
export interface RateLimitStatus {
  remaining: number;
  limit: number;
  resetAt: number;
  isLimited: boolean;
}

/**
 * Cost tracking
 */
export interface CostMetrics {
  totalCost: number;
  totalTokens: number;
  inputTokens: number;
  outputTokens: number;
  requestCount: number;
  byProvider: Record<AIProvider, ProviderCostMetrics>;
  byFeature: Record<string, FeatureCostMetrics>;
  period: {
    start: Date;
    end: Date;
  };
}

export interface ProviderCostMetrics {
  cost: number;
  tokens: number;
  requests: number;
  avgLatency: number;
  successRate: number;
}

export interface FeatureCostMetrics {
  cost: number;
  tokens: number;
  requests: number;
  avgTokensPerRequest: number;
}

/**
 * Provider health status
 */
export interface ProviderHealth {
  provider: AIProvider;
  healthy: boolean;
  latency: number;
  errorRate: number;
  lastCheck: Date;
  lastError?: string;
}

/**
 * Cache entry
 */
export interface CacheEntry<T = unknown> {
  key: string;
  value: T;
  createdAt: Date;
  expiresAt: Date;
  hits: number;
  metadata?: Record<string, unknown>;
}

/**
 * AI Service configuration
 */
export interface AIServiceConfig {
  providers: {
    openai?: OpenAIConfig;
    anthropic?: AnthropicConfig;
    google?: GoogleConfig;
    local?: LocalLLMConfig;
  };
  defaultProvider: AIProvider;
  fallbackEnabled: boolean;
  fallbackOrder: AIProvider[];
  caching: CacheConfig;
  rateLimiting: RateLimitConfig;
  costTracking: CostTrackingConfig;
  retry: RetryConfig;
}

export interface OpenAIConfig {
  apiKey: string;
  organization?: string;
  defaultModel: string;
  baseURL?: string;
}

export interface AnthropicConfig {
  apiKey: string;
  defaultModel: string;
  baseURL?: string;
}

export interface GoogleConfig {
  apiKey: string;
  defaultModel: string;
}

export interface LocalLLMConfig {
  enabled: boolean;
  endpoint: string;
  defaultModel: string;
  timeout: number;
}

export interface CacheConfig {
  enabled: boolean;
  ttl: number;
  maxSize: number;
  storage: "memory" | "redis";
}

export interface RateLimitConfig {
  enabled: boolean;
  requestsPerMinute: number;
  tokensPerMinute: number;
  requestsPerDay: number;
  perUser: {
    requestsPerMinute: number;
    requestsPerHour: number;
  };
}

export interface CostTrackingConfig {
  enabled: boolean;
  monthlyBudget: number;
  alertThreshold: number;
  hardLimit: boolean;
}

export interface RetryConfig {
  maxAttempts: number;
  initialDelay: number;
  maxDelay: number;
  backoffMultiplier: number;
  retryableErrors: AIErrorType[];
}

/**
 * Task types for AI operations
 */
export type AITaskType =
  | "cv-parsing"
  | "skills-extraction"
  | "cv-analysis"
  | "job-matching"
  | "job-description";

/**
 * Task complexity levels
 */
export type TaskComplexity = "simple" | "moderate" | "complex";

/**
 * AI Task definition
 */
export interface AITask {
  id: string;
  type: AITaskType;
  complexity: TaskComplexity;
  input: Record<string, unknown>;
  options?: AIRequestOptions;
  priority?: "low" | "normal" | "high";
  timeout?: number;
  createdAt: Date;
}
