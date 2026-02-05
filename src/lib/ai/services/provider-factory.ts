import { AIProviderService } from "./ai-provider.interface";
import { OpenAIProvider } from "./openai-provider";
import { LocalProvider } from "./local-provider";
import { GoogleProvider } from "./google-provider";
import { OpenRouterProvider } from "./openrouter-provider";
import { AITask, AIProvider } from "../types/ai-types";
import { RateLimiter, CostTracker } from "../utils";

export class ProviderFactory {
  private providers: Map<string, AIProviderService> = new Map();

  constructor(
    private rateLimiter: RateLimiter,
    private costTracker: CostTracker,
    config: {
      openaiApiKey: string;
      google?: {
        apiKey: string;
        defaultModel: string;
      };
      local?: {
        enabled: boolean;
        endpoint: string;
        model: string;
      };
      openrouter?: {
        apiKey: string;
        defaultModel: string;
        siteUrl?: string;
        siteName?: string;
      };
    },
  ) {
    if (config.openaiApiKey) {
      this.providers.set(
        "openai",
        new OpenAIProvider(config.openaiApiKey, rateLimiter, costTracker),
      );
    }

    if (config.google?.apiKey) {
      this.providers.set(
        "google",
        new GoogleProvider(
          config.google.apiKey,
          config.google.defaultModel,
          rateLimiter,
          costTracker,
        ),
      );
    }

    if (config.local?.enabled) {
      this.providers.set(
        "local",
        new LocalProvider(
          config.local.endpoint,
          config.local.model,
          rateLimiter,
          costTracker,
        ),
      );
    }

    if (config.openrouter?.apiKey) {
      this.providers.set(
        "openrouter",
        new OpenRouterProvider(
          config.openrouter.apiKey,
          config.openrouter.defaultModel,
          rateLimiter,
          costTracker,
          config.openrouter.siteUrl,
          config.openrouter.siteName,
        ),
      );
    }
  }

  getProvider(providerName: AIProvider): AIProviderService {
    const provider = this.providers.get(providerName);
    if (!provider) {
      // Fallback strategies

      // 1. If local is requested but not found, try OpenAI
      if (providerName === "local") {
        const openai = this.providers.get("openai");
        if (openai) return openai;
      }

      // 2. If OpenAI requested but not found, try Local
      if (providerName === "openai") {
        const local = this.providers.get("local");
        if (local) return local;
      }

      // 3. Fallback to whatever is available
      const firstAvailable = this.providers.values().next().value;
      if (firstAvailable) return firstAvailable;

      throw new Error(
        `Provider ${providerName} not configured and no fallbacks available`,
      );
    }
    return provider;
  }

  getProviderForTask(task: AITask): AIProviderService {
    // If a specific provider is requested in options, try to use it
    if (task.options?.provider) {
      try {
        return this.getProvider(task.options.provider);
      } catch (e) {
        // Fallback to default logic if requested provider fails
        console.warn(
          `Requested provider ${task.options.provider} not available, falling back`,
        );
      }
    }

    // Logic to select provider based on task complexity/cost
    if (task.complexity === "simple" && this.providers.has("local")) {
      return this.providers.get("local")!;
    }

    // Default to Google if available (preferred)
    if (this.providers.has("google")) {
      return this.providers.get("google")!;
    }

    // Fallback to OpenRouter
    if (this.providers.has("openrouter")) {
      return this.providers.get("openrouter")!;
    }

    // Fallback to OpenAI
    if (this.providers.has("openai")) {
      return this.providers.get("openai")!;
    }

    // If only local is available, use it
    if (this.providers.has("local")) {
      return this.providers.get("local")!;
    }

    throw new Error("No AI providers configured");
  }

  /**
   * Get the OpenRouter provider for direct streaming access
   */
  getOpenRouterProvider(): OpenRouterProvider | null {
    const provider = this.providers.get("openrouter");
    if (provider && provider instanceof OpenRouterProvider) {
      return provider;
    }
    return null;
  }
}
