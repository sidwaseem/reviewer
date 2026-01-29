import { ProviderFactory } from "./provider-factory";
import {
  AITask,
  AIResponse,
  AIServiceConfig,
  AIErrorType,
} from "../types/ai-types";
import { RateLimiter, CostTracker } from "../utils";

export class AIService {
  private factory: ProviderFactory;
  private rateLimiter: RateLimiter;
  private costTracker: CostTracker;

  constructor(config: AIServiceConfig) {
    // Initialize utils
    this.rateLimiter = new RateLimiter({
      requestsPerMinute: config.rateLimiting.requestsPerMinute,
      tokensPerMinute: config.rateLimiting.tokensPerMinute,
      requestsPerDay: config.rateLimiting.requestsPerDay,
      maxWait: 30000, // Default 30s
    });

    this.costTracker = new CostTracker({
      monthlyBudget: config.costTracking.monthlyBudget,
      alertThreshold: config.costTracking.alertThreshold,
      hardLimit: config.costTracking.hardLimit,
    });

    this.factory = new ProviderFactory(this.rateLimiter, this.costTracker, {
      openaiApiKey: config.providers.openai?.apiKey || "",
      google: config.providers.google ? {
        apiKey: config.providers.google.apiKey,
        defaultModel: config.providers.google.defaultModel,
      } : undefined,
      local: config.providers.local ? {
        enabled: config.providers.local.enabled,
        endpoint: config.providers.local.endpoint,
        model: config.providers.local.defaultModel,
      } : undefined,
    });
  }

  async executeTask(task: AITask): Promise<AIResponse> {
    try {
      const provider = this.factory.getProviderForTask(task);
      return await provider.processTask(task);
    } catch (error: any) {
      // Handle service-level errors
      return {
        success: false,
        error: {
          type: AIErrorType.UNKNOWN,
          message: error.message,
          retryable: false,
        },
        metadata: {
          requestId: "",
          provider: "openai", // Default/Unknown
          model: "",
          inputTokens: 0,
          outputTokens: 0,
          totalTokens: 0,
          latencyMs: 0,
          cost: 0,
          cached: false,
          retries: 0,
        },
      };
    }
  }
}
