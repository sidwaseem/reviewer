import { AIProviderService } from './ai-provider.interface';
import { OpenAIProvider } from './openai-provider';
import { AITask, AIProvider } from '../types/ai-types';
import { RateLimiter, CostTracker } from '../utils';

export class ProviderFactory {
  private providers: Map<string, AIProviderService> = new Map();

  constructor(
    private rateLimiter: RateLimiter,
    private costTracker: CostTracker,
    config: { openaiApiKey: string }
  ) {
    if (config.openaiApiKey) {
      this.providers.set('openai', new OpenAIProvider(config.openaiApiKey, rateLimiter, costTracker));
    }
    // Add other providers here as they are implemented
  }

  getProvider(providerName: AIProvider): AIProviderService {
    const provider = this.providers.get(providerName);
    if (!provider) {
      // Fallback to OpenAI if requested provider not found (and OpenAI exists)
      const openai = this.providers.get('openai');
      if (openai) return openai;
      throw new Error(`Provider ${providerName} not configured`);
    }
    return provider;
  }

  getProviderForTask(task: AITask): AIProviderService {
    // Logic to select provider based on task complexity/cost
    // This can be expanded based on the AI Integration Architecture document
    
    // Example logic:
    // if (task.complexity === 'simple') return this.getProvider('local');
    
    return this.getProvider('openai');
  }
}
