import { LocalProvider } from '../src/lib/ai/services/local-provider';
import { RateLimiter, CostTracker } from '../src/lib/ai/utils';
import { AITask } from '../src/lib/ai/types/ai-types';

async function verifyLocalAI() {
    console.log('Initializing dependencies...');

    // Mock utils (or use real ones if simple to instantiate)
    const rateLimiter = new RateLimiter({
        requestsPerMinute: 60,
        tokensPerMinute: 10000,
        requestsPerDay: 1000,
        maxWait: 1000
    });

    const costTracker = new CostTracker({
        monthlyBudget: 10,
        alertThreshold: 5,
        hardLimit: false
    });

    // Load env - straightforward approach for script
    require('dotenv').config();

    console.log('Creating LocalProvider...');
    const endpoint = process.env.LOCAL_LLM_ENDPOINT || "http://localhost:1234/v1";
    console.log(`Using endpoint: ${endpoint}`);

    const provider = new LocalProvider(
        endpoint,
        "llama3",
        rateLimiter,
        costTracker
    );

    console.log('Checking health...');
    const health = await provider.checkHealth();
    console.log('Health check result:', health);

    if (!health.healthy) {
        console.warn(`Is your local LLM (e.g. Ollama) running on ${endpoint}?`);
        // We continue to try a task anyway to see the error
    }

    console.log('Attempting simple task...');
    const task: AITask = {
        id: 'test-1',
        type: 'job-description', // Arbitrary type
        complexity: 'simple',
        input: {
            role: 'Software Engineer',
            company: 'Acme Corp'
        },
        createdAt: new Date(),
        options: {
            maxTokens: 50
        }
    };

    const response = await provider.processTask(task);
    console.log('Task response:', JSON.stringify(response, null, 2));
}

verifyLocalAI().catch(console.error);
