import { GoogleGenAI } from "@google/genai";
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

export class GoogleProvider implements AIProviderService {
  name = "google";
  private client: GoogleGenAI;
  private rateLimiter: RateLimiter;
  private costTracker: CostTracker;
  private defaultModel: string;

  constructor(
    apiKey: string,
    defaultModel: string,
    rateLimiter: RateLimiter,
    costTracker: CostTracker,
  ) {
    this.client = new GoogleGenAI({ apiKey });
    this.defaultModel = defaultModel;
    this.rateLimiter = rateLimiter;
    this.costTracker = costTracker;
  }

  async processTask(task: AITask): Promise<AIResponse> {
    const startTime = Date.now();
    const modelId = task.options?.model || this.defaultModel;

    try {
      // Rate limit check
      await this.rateLimiter.acquire("google");

      // Check budget
      const budgetCheck = this.costTracker.shouldAllowRequest();
      if (!budgetCheck.allowed) {
        throw new Error(`Budget exceeded: ${budgetCheck.reason}`);
      }

      // Construct prompt
      const systemPrompt = this.getSystemPrompt(task);
      const userPrompt = this.getUserPrompt(task);

      // Prepare config
      const config: any = {
        temperature: task.options?.temperature || 0.7,
        maxOutputTokens: task.options?.maxTokens,
      };

      if (
        task.type === "cv-parsing" ||
        task.type === "skills-extraction" ||
        task.type === "cv-analysis"
      ) {
        config.responseMimeType = "application/json";
      }

      // Execute request
      // client.models.generateContent({ model: ..., contents: ..., config: ... })
      const result = await this.client.models.generateContent({
        model: modelId,
        contents: [
          // System prompt is better handled via systemInstruction in config if supported,
          // or just prepended to contents if using new SDK which supports systemInstruction at top level?
          // The new SDK supports `config: { systemInstruction: ... }`.
          {
            role: "user",
            parts: [{ text: userPrompt }],
          },
        ],
        config: {
          ...config,
          systemInstruction: {
            parts: [{ text: systemPrompt }],
          },
        },
      });

      const responseContent = result.text || "";

      // Track costs
      // Usage metadata might be in result.usageMetadata
      const usage = result.usageMetadata;
      const inputTokens = usage?.promptTokenCount || 0;
      const outputTokens = usage?.candidatesTokenCount || 0;
      const totalTokens = usage?.totalTokenCount || 0;

      this.costTracker.recordUsage({
        provider: "google",
        model: modelId,
        inputTokens,
        outputTokens,
        feature: task.type,
        timestamp: new Date(),
      });

      let data;
      try {
        data = JSON.parse(responseContent || "{}");
      } catch (e) {
        // Fallback if not valid JSON
        data = { response: responseContent };
      }

      return {
        success: true,
        data,
        metadata: {
          requestId: "",
          provider: "google",
          model: modelId,
          inputTokens,
          outputTokens,
          totalTokens,
          latencyMs: Date.now() - startTime,
          cost: 0,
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
      // Simple health check
      await this.client.models.generateContent({
        model: "gemini-2.0-flash",
        contents: [{ role: "user", parts: [{ text: "ping" }] }],
      });

      return {
        provider: "google",
        healthy: true,
        latency: Date.now() - start,
        errorRate: 0,
        lastCheck: new Date(),
      };
    } catch (error: any) {
      return {
        provider: "google",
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
    return `You are an AI assistant helping with ${task.type}. Return response in JSON format.`;
  }

  private getUserPrompt(task: AITask): string {
    const template = getPromptTemplate(task.type);
    if (template && template.userPromptTemplate) {
      let prompt = template.userPromptTemplate;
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
    const aiError: AIError = {
      type: AIErrorType.UNKNOWN,
      message: error.message,
      retryable: false,
      provider: "google",
      originalError: error,
    };

    if (
      error.status === 429 ||
      error.message?.includes("quota") ||
      error.message?.includes("RESOURCE_EXHAUSTED")
    ) {
      aiError.type = AIErrorType.RATE_LIMIT;
      aiError.retryable = true;
    } else if (
      error.message?.includes("network") ||
      error.message?.includes("fetch")
    ) {
      aiError.type = AIErrorType.NETWORK_ERROR;
      aiError.retryable = true;
    }

    return {
      success: false,
      error: aiError,
      metadata: {
        requestId: "",
        provider: "google",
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
