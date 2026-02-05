import {
  AIResponse,
  AITask,
  ProviderHealth,
  AIError,
  AIErrorType,
  AVAILABLE_MODELS,
  AIStreamChunk,
} from "../types/ai-types";
import { AIProviderService } from "./ai-provider.interface";
import { RateLimiter, CostTracker } from "../utils";
import { getPromptTemplate } from "../prompts";

const OPENROUTER_API_URL = "https://openrouter.ai/api/v1/chat/completions";

interface OpenRouterMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

interface OpenRouterStreamChoice {
  index: number;
  delta: {
    role?: string;
    content?: string;
  };
  finish_reason: string | null;
}

interface OpenRouterStreamChunk {
  id: string;
  object: string;
  created: number;
  model: string;
  choices: OpenRouterStreamChoice[];
  usage?: {
    prompt_tokens: number;
    completion_tokens: number;
    total_tokens: number;
  };
}

interface OpenRouterNonStreamResponse {
  id: string;
  object: string;
  created: number;
  model: string;
  choices: {
    index: number;
    message: {
      role: string;
      content: string;
    };
    finish_reason: string;
  }[];
  usage: {
    prompt_tokens: number;
    completion_tokens: number;
    total_tokens: number;
  };
}

export class OpenRouterProvider implements AIProviderService {
  name = "openrouter";
  private apiKey: string;
  private defaultModel: string;
  private rateLimiter: RateLimiter;
  private costTracker: CostTracker;
  private siteUrl?: string;
  private siteName?: string;

  constructor(
    apiKey: string,
    defaultModel: string,
    rateLimiter: RateLimiter,
    costTracker: CostTracker,
    siteUrl?: string,
    siteName?: string,
  ) {
    this.apiKey = apiKey;
    this.defaultModel = defaultModel;
    this.rateLimiter = rateLimiter;
    this.costTracker = costTracker;
    this.siteUrl = siteUrl;
    this.siteName = siteName;
  }

  async processTask(task: AITask): Promise<AIResponse> {
    const startTime = Date.now();
    const modelId = task.options?.model || this.defaultModel;
    const isStreaming = task.options?.stream === true;

    try {
      await this.rateLimiter.acquire("openrouter");

      const budgetCheck = this.costTracker.shouldAllowRequest();
      if (!budgetCheck.allowed) {
        throw new Error(`Budget exceeded: ${budgetCheck.reason}`);
      }

      const messages = this.buildMessages(task);

      if (isStreaming && task.options?.onChunk) {
        return await this.processStreamingRequest(
          task,
          modelId,
          messages,
          startTime,
        );
      } else {
        return await this.processNonStreamingRequest(
          task,
          modelId,
          messages,
          startTime,
        );
      }
    } catch (error: any) {
      return this.handleError(error, modelId);
    }
  }

  private async processNonStreamingRequest(
    task: AITask,
    modelId: string,
    messages: OpenRouterMessage[],
    startTime: number,
  ): Promise<AIResponse> {
    const headers = this.buildHeaders();

    const body = JSON.stringify({
      model: modelId,
      messages,
      temperature: task.options?.temperature ?? 0.7,
      max_tokens: task.options?.maxTokens,
      stream: false,
    });

    const response = await fetch(OPENROUTER_API_URL, {
      method: "POST",
      headers,
      body,
      signal: task.options?.signal,
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw this.createApiError(response.status, errorData);
    }

    const data: OpenRouterNonStreamResponse = await response.json();
    const responseContent = data.choices[0]?.message?.content || "";

    const inputTokens = data.usage?.prompt_tokens || 0;
    const outputTokens = data.usage?.completion_tokens || 0;
    const totalTokens = data.usage?.total_tokens || 0;

    this.trackCosts(modelId, inputTokens, outputTokens, task.type);

    const costCalc = this.costTracker.calculateCost(
      modelId,
      inputTokens,
      outputTokens,
    );

    let parsedData: any;
    try {
      parsedData = JSON.parse(responseContent);
    } catch {
      parsedData = { content: responseContent };
    }

    return {
      success: true,
      data: parsedData,
      metadata: {
        requestId: data.id,
        provider: "openrouter",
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
  }

  private async processStreamingRequest(
    task: AITask,
    modelId: string,
    messages: OpenRouterMessage[],
    startTime: number,
  ): Promise<AIResponse> {
    const headers = this.buildHeaders();
    const onChunk = task.options?.onChunk!;

    const body = JSON.stringify({
      model: modelId,
      messages,
      temperature: task.options?.temperature ?? 0.7,
      max_tokens: task.options?.maxTokens,
      stream: true,
    });

    const response = await fetch(OPENROUTER_API_URL, {
      method: "POST",
      headers,
      body,
      signal: task.options?.signal,
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw this.createApiError(response.status, errorData);
    }

    if (!response.body) {
      throw new Error("Response body is null - streaming not supported");
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = "";
    let fullContent = "";
    let requestId = "";
    let finishReason = "";
    let usage = { promptTokens: 0, completionTokens: 0, totalTokens: 0 };

    try {
      while (true) {
        const { done, value } = await reader.read();

        if (done) {
          break;
        }

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() || "";

        for (const line of lines) {
          const trimmedLine = line.trim();

          // Skip empty lines and comments (OpenRouter sends processing comments)
          if (!trimmedLine || trimmedLine.startsWith(":")) {
            continue;
          }

          // Handle SSE data lines
          if (trimmedLine.startsWith("data: ")) {
            const data = trimmedLine.slice(6);

            // Check for stream end
            if (data === "[DONE]") {
              onChunk({
                content: "",
                done: true,
                metadata: { finishReason, usage },
              });
              continue;
            }

            try {
              const parsed: OpenRouterStreamChunk = JSON.parse(data);
              requestId = parsed.id || requestId;

              if (parsed.choices && parsed.choices.length > 0) {
                const choice = parsed.choices[0];
                const content = choice.delta?.content || "";

                if (content) {
                  fullContent += content;
                  onChunk({
                    content,
                    done: false,
                  });
                }

                if (choice.finish_reason) {
                  finishReason = choice.finish_reason;
                }
              }

              // Capture usage from final chunk
              if (parsed.usage) {
                usage = {
                  promptTokens: parsed.usage.prompt_tokens,
                  completionTokens: parsed.usage.completion_tokens,
                  totalTokens: parsed.usage.total_tokens,
                };
              }
            } catch (parseError) {
              // Skip malformed JSON chunks
              console.warn("Failed to parse SSE chunk:", data);
            }
          }
        }
      }
    } finally {
      reader.releaseLock();
    }

    // Track costs
    this.trackCosts(modelId, usage.promptTokens, usage.completionTokens, task.type);

    const costCalc = this.costTracker.calculateCost(
      modelId,
      usage.promptTokens,
      usage.completionTokens,
    );

    let parsedData: any;
    try {
      parsedData = JSON.parse(fullContent);
    } catch {
      parsedData = { content: fullContent };
    }

    return {
      success: true,
      data: parsedData,
      metadata: {
        requestId,
        provider: "openrouter",
        model: modelId,
        inputTokens: usage.promptTokens,
        outputTokens: usage.completionTokens,
        totalTokens: usage.totalTokens,
        latencyMs: Date.now() - startTime,
        cost: costCalc.totalCost,
        cached: false,
        retries: 0,
      },
    };
  }

  async checkHealth(): Promise<ProviderHealth> {
    const start = Date.now();
    try {
      // Use the models endpoint to check health
      const response = await fetch("https://openrouter.ai/api/v1/models", {
        method: "GET",
        headers: {
          Authorization: `Bearer ${this.apiKey}`,
        },
      });

      if (!response.ok) {
        throw new Error(`Health check failed: ${response.status}`);
      }

      return {
        provider: "openrouter",
        healthy: true,
        latency: Date.now() - start,
        errorRate: 0,
        lastCheck: new Date(),
      };
    } catch (error: any) {
      return {
        provider: "openrouter",
        healthy: false,
        latency: Date.now() - start,
        errorRate: 1,
        lastCheck: new Date(),
        lastError: error.message,
      };
    }
  }

  /**
   * Stream a completion - convenience method for direct streaming access
   */
  async *streamCompletion(
    messages: OpenRouterMessage[],
    options: {
      model?: string;
      temperature?: number;
      maxTokens?: number;
      signal?: AbortSignal;
    } = {},
  ): AsyncGenerator<AIStreamChunk> {
    const modelId = options.model || this.defaultModel;
    const headers = this.buildHeaders();

    const body = JSON.stringify({
      model: modelId,
      messages,
      temperature: options.temperature ?? 0.7,
      max_tokens: options.maxTokens,
      stream: true,
    });

    const response = await fetch(OPENROUTER_API_URL, {
      method: "POST",
      headers,
      body,
      signal: options.signal,
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw this.createApiError(response.status, errorData);
    }

    if (!response.body) {
      throw new Error("Response body is null");
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = "";

    try {
      while (true) {
        const { done, value } = await reader.read();

        if (done) {
          break;
        }

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() || "";

        for (const line of lines) {
          const trimmedLine = line.trim();

          if (!trimmedLine || trimmedLine.startsWith(":")) {
            continue;
          }

          if (trimmedLine.startsWith("data: ")) {
            const data = trimmedLine.slice(6);

            if (data === "[DONE]") {
              yield { content: "", done: true };
              return;
            }

            try {
              const parsed: OpenRouterStreamChunk = JSON.parse(data);

              if (parsed.choices && parsed.choices.length > 0) {
                const choice = parsed.choices[0];
                const content = choice.delta?.content || "";

                if (content) {
                  yield { content, done: false };
                }

                if (choice.finish_reason) {
                  yield {
                    content: "",
                    done: true,
                    metadata: {
                      finishReason: choice.finish_reason,
                      usage: parsed.usage
                        ? {
                            promptTokens: parsed.usage.prompt_tokens,
                            completionTokens: parsed.usage.completion_tokens,
                            totalTokens: parsed.usage.total_tokens,
                          }
                        : undefined,
                    },
                  };
                }
              }
            } catch {
              // Skip malformed chunks
            }
          }
        }
      }
    } finally {
      reader.releaseLock();
    }
  }

  private buildHeaders(): Record<string, string> {
    const headers: Record<string, string> = {
      Authorization: `Bearer ${this.apiKey}`,
      "Content-Type": "application/json",
      "HTTP-Referer": this.siteUrl || "https://localhost",
      "X-Title": this.siteName || "AI Service",
    };
    return headers;
  }

  private buildMessages(task: AITask): OpenRouterMessage[] {
    return [
      {
        role: "system",
        content: this.getSystemPrompt(task),
      },
      {
        role: "user",
        content: this.getUserPrompt(task),
      },
    ];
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
      for (const [key, value] of Object.entries(task.input)) {
        const stringValue =
          typeof value === "string" ? value : JSON.stringify(value);
        prompt = prompt.replace(new RegExp(`{{${key}}}`, "g"), stringValue);
      }
      return prompt;
    }
    return JSON.stringify(task.input);
  }

  private trackCosts(
    modelId: string,
    inputTokens: number,
    outputTokens: number,
    feature: string,
  ): void {
    this.costTracker.recordUsage({
      provider: "openrouter",
      model: modelId,
      inputTokens,
      outputTokens,
      feature,
      timestamp: new Date(),
    });
  }

  private createApiError(status: number, errorData: any): Error {
    const message = errorData?.error?.message || `API Error: ${status}`;
    const error = new Error(message) as any;
    error.status = status;
    error.data = errorData;
    return error;
  }

  private handleError(error: any, model: string): AIResponse {
    const aiError: AIError = {
      type: AIErrorType.UNKNOWN,
      message: error.message,
      retryable: false,
      provider: "openrouter",
      originalError: error,
    };

    if (error.status === 429) {
      aiError.type = AIErrorType.RATE_LIMIT;
      aiError.retryable = true;
    } else if (error.status === 401 || error.status === 403) {
      aiError.type = AIErrorType.AUTHENTICATION_ERROR;
      aiError.retryable = false;
    } else if (error.status >= 500) {
      aiError.type = AIErrorType.MODEL_UNAVAILABLE;
      aiError.retryable = true;
    } else if (error.name === "AbortError") {
      aiError.type = AIErrorType.TIMEOUT;
      aiError.retryable = false;
    }

    return {
      success: false,
      error: aiError,
      metadata: {
        requestId: "",
        provider: "openrouter",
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
