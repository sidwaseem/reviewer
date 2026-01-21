import type { AIResponse, AITask, ProviderHealth } from '../types/ai-types';

/**
 * Interface for AI Providers
 */
export interface AIProviderService {
  /**
   * Provider name/identifier
   */
  name: string;

  /**
   * Execute a task using the provider
   */
  processTask(task: AITask): Promise<AIResponse>;

  /**
   * Check provider health
   */
  checkHealth(): Promise<ProviderHealth>;
}
