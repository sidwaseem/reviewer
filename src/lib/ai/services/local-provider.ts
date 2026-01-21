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

export class LocalProvider implements AIProviderService {
    name = "local";
    private client: OpenAI;
    private rateLimiter: RateLimiter;
    private costTracker: CostTracker;
    private modelId: string;

    constructor(
        endpoint: string,
        modelId: string,
        rateLimiter: RateLimiter,
        costTracker: CostTracker,
    ) {
        this.client = new OpenAI({
            baseURL: endpoint,
            apiKey: "not-needed", // Local LLMs typically don't require an API key
        });
        this.modelId = modelId;
        this.rateLimiter = rateLimiter;
        this.costTracker = costTracker;
    }

    async processTask(task: AITask): Promise<AIResponse> {
        const startTime = Date.now();
        // Use configured local model or fallback to task-specific override if provided (though unlikely for local)
        const modelId = task.options?.model || this.modelId;

        try {
            // Rate limit check (local might need different limits, but reusing existing strategy is safe)
            await this.rateLimiter.acquire("local");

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
                // response_format: { type: "json_object" }, // Local models might not support this strictly, leaving out for compatibility unless tested
            });

            const responseContent = completion.choices[0]?.message?.content || "";
            const usage = completion.usage;

            // Track stats
            const inputTokens = usage?.prompt_tokens || 0;
            const outputTokens = usage?.completion_tokens || 0;
            const totalTokens = usage?.total_tokens || 0;

            // Local is usually "free" in terms of direct API cost, but we track for consistency
            const costCalc = { totalCost: 0 };

            this.costTracker.recordUsage({
                provider: "local",
                model: modelId,
                inputTokens,
                outputTokens,
                feature: task.type,
                timestamp: new Date(),
            });

            // Try to parse JSON if expected, otherwise return content string wrapped
            let data;
            try {
                data = JSON.parse(responseContent);
            } catch (e) {
                // Fallback for non-JSON responses (or malformed JSON) from local models
                data = { response: responseContent };
            }

            return {
                success: true,
                data,
                metadata: {
                    requestId: completion.id,
                    provider: "local",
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
            await this.client.models.list();
            return {
                provider: "local",
                healthy: true,
                latency: Date.now() - start,
                errorRate: 0,
                lastCheck: new Date(),
            };
        } catch (error: any) {
            return {
                provider: "local",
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
            // Simplified system prompt for local models which might be less instruction-following capable than GPT-4
            return template.systemPrompt;
        }
        return `You are an AI assistant helping with ${task.type}.`;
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
            provider: "local",
            originalError: error,
        };

        if (error.code === 'ECONNREFUSED') {
            aiError.type = AIErrorType.NETWORK_ERROR;
            aiError.retryable = true;
            aiError.message = "Could not connect to local LLM server. Is it running?";
        }

        return {
            success: false,
            error: aiError,
            metadata: {
                requestId: "",
                provider: "local",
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
