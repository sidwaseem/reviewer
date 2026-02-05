/**
 * Cost Tracker - Track and optimize AI API costs
 */

import type {
  AIProvider,
  CostMetrics,
  ProviderCostMetrics,
  FeatureCostMetrics,
  AVAILABLE_MODELS,
} from "../types/ai-types";

/**
 * Cost tracking configuration
 */
export interface CostTrackerConfig {
  monthlyBudget: number;
  alertThreshold: number; // Percentage (0-1) to trigger alerts
  hardLimit: boolean; // Stop requests when budget exceeded
  perUserLimit?: Record<string, number>; // tier -> monthly limit
}

/**
 * Token usage for a request
 */
export interface TokenUsage {
  provider: AIProvider;
  model: string;
  inputTokens: number;
  outputTokens: number;
  feature: string;
  userId?: string;
  timestamp: Date;
}

/**
 * Cost calculation result
 */
export interface CostCalculation {
  inputCost: number;
  outputCost: number;
  totalCost: number;
}

/**
 * Budget status
 */
export interface BudgetStatus {
  used: number;
  remaining: number;
  percentage: number;
  isOverBudget: boolean;
  isNearLimit: boolean;
  projectedEndOfMonth: number;
}

/**
 * Model pricing (per 1K tokens)
 */
const MODEL_PRICING: Record<string, { input: number; output: number }> = {
  "gemini-3-flash-preview": { input: 0, output: 0 },
  "gpt-4-turbo-preview": { input: 0.01, output: 0.03 },
  "gpt-4o": { input: 0.005, output: 0.015 },
  "gpt-4": { input: 0.03, output: 0.06 },
  "gpt-3.5-turbo": { input: 0.0005, output: 0.0015 },
  "claude-3-5-sonnet-20241022": { input: 0.003, output: 0.015 },
  "claude-3-opus-20240229": { input: 0.015, output: 0.075 },
  "claude-3-haiku-20240307": { input: 0.00025, output: 0.00125 },
  "llama3:8b": { input: 0, output: 0 },
  "llama3:70b": { input: 0, output: 0 },
  mistral: { input: 0, output: 0 },
};

/**
 * Cost tracker implementation
 */
export class CostTracker {
  private config: CostTrackerConfig;
  private usageHistory: TokenUsage[] = [];
  private currentPeriodStart: Date;

  constructor(config: CostTrackerConfig) {
    this.config = config;
    this.currentPeriodStart = this.getMonthStart();
  }

  /**
   * Get the start of the current month
   */
  private getMonthStart(): Date {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  }

  /**
   * Calculate cost for a request
   */
  calculateCost(
    model: string,
    inputTokens: number,
    outputTokens: number,
  ): CostCalculation {
    const pricing = MODEL_PRICING[model] || { input: 0.01, output: 0.03 };

    const inputCost = (inputTokens / 1000) * pricing.input;
    const outputCost = (outputTokens / 1000) * pricing.output;

    return {
      inputCost,
      outputCost,
      totalCost: inputCost + outputCost,
    };
  }

  /**
   * Record token usage
   */
  recordUsage(usage: TokenUsage): CostCalculation {
    // Reset if new month
    if (
      new Date() >=
      new Date(
        this.currentPeriodStart.getFullYear(),
        this.currentPeriodStart.getMonth() + 1,
        1,
      )
    ) {
      this.usageHistory = [];
      this.currentPeriodStart = this.getMonthStart();
    }

    this.usageHistory.push(usage);

    return this.calculateCost(
      usage.model,
      usage.inputTokens,
      usage.outputTokens,
    );
  }

  /**
   * Get current budget status
   */
  getBudgetStatus(): BudgetStatus {
    const metrics = this.getMetrics();
    const used = metrics.totalCost;
    const remaining = Math.max(0, this.config.monthlyBudget - used);
    const percentage = used / this.config.monthlyBudget;

    // Calculate projected end-of-month usage
    const now = new Date();
    const daysInMonth = new Date(
      now.getFullYear(),
      now.getMonth() + 1,
      0,
    ).getDate();
    const dayOfMonth = now.getDate();
    const dailyRate = used / dayOfMonth;
    const projectedEndOfMonth = dailyRate * daysInMonth;

    return {
      used,
      remaining,
      percentage,
      isOverBudget: used >= this.config.monthlyBudget,
      isNearLimit: percentage >= this.config.alertThreshold,
      projectedEndOfMonth,
    };
  }

  /**
   * Check if a request should be allowed based on budget
   */
  shouldAllowRequest(estimatedCost?: number): {
    allowed: boolean;
    reason?: string;
  } {
    const status = this.getBudgetStatus();

    if (this.config.hardLimit && status.isOverBudget) {
      return {
        allowed: false,
        reason: "Monthly budget exceeded",
      };
    }

    if (
      estimatedCost &&
      status.used + estimatedCost > this.config.monthlyBudget
    ) {
      if (this.config.hardLimit) {
        return {
          allowed: false,
          reason: "Request would exceed monthly budget",
        };
      }
    }

    return { allowed: true };
  }

  /**
   * Check user-specific limits
   */
  checkUserLimit(
    userId: string,
    tier: string,
  ): { allowed: boolean; remaining: number } {
    const limit = this.config.perUserLimit?.[tier];
    if (!limit) {
      return { allowed: true, remaining: Infinity };
    }

    const userUsage = this.usageHistory.filter((u) => u.userId === userId);
    const userCost = userUsage.reduce((sum, u) => {
      const cost = this.calculateCost(u.model, u.inputTokens, u.outputTokens);
      return sum + cost.totalCost;
    }, 0);

    return {
      allowed: userCost < limit,
      remaining: Math.max(0, limit - userCost),
    };
  }

  /**
   * Get comprehensive metrics
   */
  getMetrics(): CostMetrics {
    const periodStart = this.currentPeriodStart;
    const periodEnd = new Date();

    const byProvider: Record<AIProvider, ProviderCostMetrics> = {
      openai: this.initProviderMetrics(),
      anthropic: this.initProviderMetrics(),
      local: this.initProviderMetrics(),
      google: this.initProviderMetrics(),
      openrouter: this.initProviderMetrics(),
    };

    const byFeature: Record<string, FeatureCostMetrics> = {};

    let totalCost = 0;
    let totalTokens = 0;
    let inputTokens = 0;
    let outputTokens = 0;

    for (const usage of this.usageHistory) {
      const cost = this.calculateCost(
        usage.model,
        usage.inputTokens,
        usage.outputTokens,
      );

      totalCost += cost.totalCost;
      totalTokens += usage.inputTokens + usage.outputTokens;
      inputTokens += usage.inputTokens;
      outputTokens += usage.outputTokens;

      // Update provider metrics
      const providerMetrics = byProvider[usage.provider];
      providerMetrics.cost += cost.totalCost;
      providerMetrics.tokens += usage.inputTokens + usage.outputTokens;
      providerMetrics.requests += 1;

      // Update feature metrics
      if (!byFeature[usage.feature]) {
        byFeature[usage.feature] = {
          cost: 0,
          tokens: 0,
          requests: 0,
          avgTokensPerRequest: 0,
        };
      }
      byFeature[usage.feature].cost += cost.totalCost;
      byFeature[usage.feature].tokens += usage.inputTokens + usage.outputTokens;
      byFeature[usage.feature].requests += 1;
    }

    // Calculate averages
    for (const metrics of Object.values(byFeature)) {
      metrics.avgTokensPerRequest =
        metrics.requests > 0 ? metrics.tokens / metrics.requests : 0;
    }

    return {
      totalCost,
      totalTokens,
      inputTokens,
      outputTokens,
      requestCount: this.usageHistory.length,
      byProvider,
      byFeature,
      period: {
        start: periodStart,
        end: periodEnd,
      },
    };
  }

  /**
   * Initialize empty provider metrics
   */
  private initProviderMetrics(): ProviderCostMetrics {
    return {
      cost: 0,
      tokens: 0,
      requests: 0,
      avgLatency: 0,
      successRate: 1,
    };
  }

  /**
   * Get cost optimization suggestions
   */
  getOptimizationSuggestions(): string[] {
    const suggestions: string[] = [];
    const metrics = this.getMetrics();

    // Check provider distribution
    const openaiCost = metrics.byProvider.openai.cost;
    const totalCost = metrics.totalCost;

    if (openaiCost / totalCost > 0.8) {
      suggestions.push(
        "Consider using Claude for some tasks - it may be more cost-effective for certain use cases",
      );
    }

    // Check for high-cost features
    for (const [feature, featureMetrics] of Object.entries(metrics.byFeature)) {
      if (featureMetrics.avgTokensPerRequest > 5000) {
        suggestions.push(
          `${feature}: Consider optimizing prompts to reduce token usage (avg ${Math.round(featureMetrics.avgTokensPerRequest)} tokens/request)`,
        );
      }
    }

    // Check if local LLM could help
    if (metrics.byProvider.local.requests === 0 && metrics.totalCost > 50) {
      suggestions.push(
        "Consider enabling local LLM for simple tasks to reduce costs",
      );
    }

    // Budget projection warning
    const status = this.getBudgetStatus();
    if (status.projectedEndOfMonth > this.config.monthlyBudget * 1.2) {
      suggestions.push(
        `Projected to exceed budget by ${Math.round((status.projectedEndOfMonth / this.config.monthlyBudget - 1) * 100)}% - consider reducing usage`,
      );
    }

    return suggestions;
  }

  /**
   * Estimate cost for a task
   */
  estimateCost(
    model: string,
    estimatedInputTokens: number,
    estimatedOutputTokens: number,
  ): CostCalculation {
    return this.calculateCost(
      model,
      estimatedInputTokens,
      estimatedOutputTokens,
    );
  }

  /**
   * Get usage history
   */
  getUsageHistory(filters?: {
    provider?: AIProvider;
    feature?: string;
    userId?: string;
    startDate?: Date;
    endDate?: Date;
  }): TokenUsage[] {
    let filtered = this.usageHistory;

    if (filters?.provider) {
      filtered = filtered.filter((u) => u.provider === filters.provider);
    }

    if (filters?.feature) {
      filtered = filtered.filter((u) => u.feature === filters.feature);
    }

    if (filters?.userId) {
      filtered = filtered.filter((u) => u.userId === filters.userId);
    }

    if (filters?.startDate) {
      filtered = filtered.filter((u) => u.timestamp >= filters.startDate!);
    }

    if (filters?.endDate) {
      filtered = filtered.filter((u) => u.timestamp <= filters.endDate!);
    }

    return filtered;
  }

  /**
   * Export metrics for reporting
   */
  exportMetrics(): string {
    const metrics = this.getMetrics();
    const status = this.getBudgetStatus();

    return JSON.stringify(
      {
        metrics,
        budgetStatus: status,
        suggestions: this.getOptimizationSuggestions(),
        exportedAt: new Date().toISOString(),
      },
      null,
      2,
    );
  }

  /**
   * Clear usage history
   */
  clearHistory(): void {
    this.usageHistory = [];
    this.currentPeriodStart = this.getMonthStart();
  }
}

/**
 * Create default cost tracker
 */
export function createDefaultCostTracker(): CostTracker {
  return new CostTracker({
    monthlyBudget: 500,
    alertThreshold: 0.8,
    hardLimit: false,
    perUserLimit: {
      free: 10,
      pro: 100,
      enterprise: 1000,
    },
  });
}

/**
 * Format cost as currency
 */
export function formatCost(cost: number, currency: string = "USD"): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    minimumFractionDigits: 4,
    maximumFractionDigits: 4,
  }).format(cost);
}

/**
 * Format token count
 */
export function formatTokens(tokens: number): string {
  if (tokens >= 1000000) {
    return `${(tokens / 1000000).toFixed(2)}M`;
  }
  if (tokens >= 1000) {
    return `${(tokens / 1000).toFixed(1)}K`;
  }
  return tokens.toString();
}
