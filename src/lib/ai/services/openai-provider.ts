import OpenAI from "openai";
import {
  AIResponse,
  AITask,
  ProviderHealth,
  AIError,
  AIErrorType,
  AVAILABLE_MODELS,
} from "../types/ai-types";
import { AIProviderService } from "./ai-provider.interface";
import { RateLimiter, CostTracker } from "../utils";
import { getPromptTemplate } from "../prompts";

export class OpenAIProvider implements AIProviderService {
  name = "openai";
  private client: OpenAI;
  private rateLimiter: RateLimiter;
  private costTracker: CostTracker;

  constructor(
    apiKey: string,
    rateLimiter: RateLimiter,
    costTracker: CostTracker,
    organization?: string,
  ) {
    this.client = new OpenAI({
      apiKey,
      organization,
    });
    this.rateLimiter = rateLimiter;
    this.costTracker = costTracker;
  }

  async processTask(task: AITask): Promise<AIResponse> {
    const startTime = Date.now();
    const modelId =
      task.options?.model || AVAILABLE_MODELS["gpt-4-turbo"].modelId;

    try {
      // Rate limit check
      await this.rateLimiter.acquire("openai");

      // Check budget
      const budgetCheck = this.costTracker.shouldAllowRequest();
      if (!budgetCheck.allowed) {
        throw new Error(`Budget exceeded: ${budgetCheck.reason}`);
      }

      // Construct messages
      const messages: OpenAI.Chat.Completions.ChatCompletionMessageParam[] = [
        {
          role: "system",
          content: this.getSystemPrompt(task),
        },
        {
          role: "user",
          content: this.getUserPrompt(task),
        },
      ];

      // Execute request
      const completion = await this.client.chat.completions.create({
        model: modelId,
        messages,
        temperature: task.options?.temperature || 0.7,
        max_tokens: task.options?.maxTokens,
        response_format: { type: "json_object" }, // Enforce JSON for structured tasks
      });

      const responseContent = completion.choices[0]?.message?.content || "";
      const usage = completion.usage;

      // Track costs
      const inputTokens = usage?.prompt_tokens || 0;
      const outputTokens = usage?.completion_tokens || 0;
      const totalTokens = usage?.total_tokens || 0;

      const costCalc = this.costTracker.calculateCost(
        modelId,
        inputTokens,
        outputTokens,
      );

      this.costTracker.recordUsage({
        provider: "openai",
        model: modelId,
        inputTokens,
        outputTokens,
        feature: task.type,
        timestamp: new Date(),
      });

      return {
        success: true,
        data: JSON.parse(responseContent), // Assuming JSON response
        metadata: {
          requestId: completion.id,
          provider: "openai",
          model: modelId,
          inputTokens,
          outputTokens,
          totalTokens,
          latencyMs: Date.now() - startTime,
          cost: costCalc.totalCost,
          cached: false,
          retries: 0,
        },
      };
    } catch (error: any) {
      return this.handleError(error, modelId);
    }
  }

  async checkHealth(): Promise<ProviderHealth> {
    const start = Date.now();
    try {
      await this.client.models.list();
      return {
        provider: "openai",
        healthy: true,
        latency: Date.now() - start,
        errorRate: 0, // Placeholder
        lastCheck: new Date(),
      };
    } catch (error: any) {
      return {
        provider: "openai",
        healthy: false,
        latency: Date.now() - start,
        errorRate: 1,
        lastCheck: new Date(),
        lastError: error.message,
      };
    }
  }

  private getSystemPrompt(task: AITask): string {
    const template = getPromptTemplate(task.type);
    if (template && template.systemPrompt) {
      return template.systemPrompt;
    }
    return `You are an AI assistant helping with ${task.type}. Please output valid JSON.`;
  }

  private getUserPrompt(task: AITask): string {
    const template = getPromptTemplate(task.type);
    if (template && template.userPromptTemplate) {
      let prompt = template.userPromptTemplate;
      // Interpolate variables
      for (const [key, value] of Object.entries(task.input)) {
        const stringValue =
          typeof value === "string" ? value : JSON.stringify(value);
        prompt = prompt.replace(new RegExp(`{{${key}}}`, "g"), stringValue);
      }
      return prompt;
    }
    return JSON.stringify(task.input);
  }

  private handleError(error: any, model: string): AIResponse {
    // Map OpenAI errors to AIError
    const aiError: AIError = {
      type: AIErrorType.UNKNOWN,
      message: error.message,
      retryable: false,
      provider: "openai",
      originalError: error,
    };

    if (error instanceof OpenAI.APIError) {
      if (error.status === 429) {
        aiError.type = AIErrorType.RATE_LIMIT;
        aiError.retryable = true;
      } else if (error.status && error.status >= 500) {
        aiError.type = AIErrorType.MODEL_UNAVAILABLE;
        aiError.retryable = true;
      }
    }

    return {
      success: false,
      error: aiError,
      metadata: {
        requestId: "",
        provider: "openai",
        model,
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
