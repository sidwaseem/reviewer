import { AIService } from "./services/ai-service";
import { AIErrorType } from "./types/ai-types";

let aiServiceInstance: AIService | null = null;

export function getAIService(): AIService {
  if (!aiServiceInstance) {
    aiServiceInstance = new AIService({
      providers: {
        openai: {
          apiKey: process.env.OPENAI_API_KEY || "",
          defaultModel: process.env.OPENAI_MODEL || "gemini-3-flash-preview",
        },
        google: {
          apiKey:
            process.env.GOOGLE_API_KEY ||
            (process.env.OPENAI_API_KEY?.startsWith("AIza")
              ? process.env.OPENAI_API_KEY
              : ""),
          defaultModel: "gemini-2.0-flash",
        },
        local: {
          enabled: process.env.LOCAL_LLM_ENABLED === "true",
          endpoint:
            process.env.LOCAL_LLM_ENDPOINT || "http://localhost:1234/v1",
          defaultModel: process.env.LOCAL_LLM_MODEL || "gemini-3-flash-preview",
          timeout: 60000,
        },
      },
      defaultProvider: "google",
      fallbackEnabled: true,
      fallbackOrder: ["openai", "google"],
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
