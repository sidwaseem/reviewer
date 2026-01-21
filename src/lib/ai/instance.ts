import { AIService } from "./services/ai-service";
import { AIErrorType } from "./types/ai-types";

let aiServiceInstance: AIService | null = null;

export function getAIService(): AIService {
  if (!aiServiceInstance) {
    aiServiceInstance = new AIService({
      providers: {
        openai: {
          apiKey: process.env.OPENAI_API_KEY || "",
          defaultModel: process.env.OPENAI_MODEL || "gpt-4-turbo-preview",
        },
        local: {
          enabled: process.env.LOCAL_LLM_ENABLED === "true",
          endpoint: process.env.LOCAL_LLM_ENDPOINT || "http://localhost:1234/v1",
          defaultModel: process.env.LOCAL_LLM_MODEL || "mistralai/devstral-small-2-2512",
          timeout: 60000,
        },
      },
      defaultProvider: (process.env.LOCAL_LLM_ENABLED === "true") ? "local" : "openai",
      fallbackEnabled: true,
      fallbackOrder: ["openai"],
      caching: {
        enabled: true,
        ttl: 3600,
        maxSize: 100,
        storage: "memory",
      },
      rateLimiting: {
        enabled: true,
        requestsPerMinute: 60,
        tokensPerMinute: 90000,
        requestsPerDay: 1000,
        perUser: {
          requestsPerMinute: 10,
          requestsPerHour: 50,
        },
      },
      costTracking: {
        enabled: true,
        monthlyBudget: 50,
        alertThreshold: 40,
        hardLimit: true,
      },
      retry: {
        maxAttempts: 3,
        initialDelay: 1000,
        maxDelay: 5000,
        backoffMultiplier: 2,
        retryableErrors: [
          AIErrorType.TIMEOUT,
          AIErrorType.RATE_LIMIT,
          AIErrorType.NETWORK_ERROR,
          AIErrorType.MODEL_UNAVAILABLE,
        ],
      },
    });
  }
  return aiServiceInstance;
}
