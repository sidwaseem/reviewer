import { AIService } from "../src/lib/ai/services/ai-service";
import {
  AITask,
  AITaskType,
  TaskComplexity,
  AIErrorType,
} from "../src/lib/ai/types/ai-types";

async function main() {
  console.log("Starting AI Service Verification...");

  // 1. Initialize Service with dummy config
  const config = {
    providers: {
      openai: {
        apiKey: "sk-dummy-key-for-testing",
        defaultModel: "gemini-3-flash-preview",
      },
      google: {
        apiKey: "AIza-dummy-key",
        defaultModel: "gemini-2.0-flash",
      },
    },
    defaultProvider: "google" as const,
    fallbackEnabled: false,
    fallbackOrder: [],
    caching: {
      enabled: false,
      ttl: 3600,
      maxSize: 100,
      storage: "memory" as const,
    },
    rateLimiting: {
      enabled: true,
      requestsPerMinute: 60,
      tokensPerMinute: 10000,
      requestsPerDay: 1000,
      perUser: {
        requestsPerMinute: 10,
        requestsPerHour: 100,
      },
    },
    costTracking: {
      enabled: true,
      monthlyBudget: 100,
      alertThreshold: 80,
      hardLimit: true,
    },
    retry: {
      maxAttempts: 3,
      initialDelay: 1000,
      maxDelay: 5000,
      backoffMultiplier: 2,
      retryableErrors: [AIErrorType.RATE_LIMIT, AIErrorType.TIMEOUT],
    },
  };

  try {
    const service = new AIService(config);
    console.log("✅ AIService initialized successfully");

    // 2. Create a dummy task
    const task: AITask = {
      id: "test-task-1",
      type: "cv-parsing" as AITaskType,
      complexity: "simple" as TaskComplexity,
      input: {
        text: "This is a sample CV text for testing purposes.",
      },
      createdAt: new Date(),
    };

    console.log("Executing task...");
    const response = await service.executeTask(task);

    console.log("Task execution completed.");
    console.log("Response success:", response.success);

    if (response.success) {
      console.log(
        "✅ Task succeeded (Unexpected with dummy key, did you set a real key?)",
      );
      console.log("Data:", response.data);
    } else {
      console.log("❌ Task failed (Expected with dummy key)");
      console.log("Error Type:", response.error?.type);
      console.log("Error Message:", response.error?.message);

      // We expect failure due to invalid API key
      if (
        response.error?.message?.includes("401") ||
        response.error?.message?.includes("Incorrect API key")
      ) {
        console.log("✅ Error matched expected 401/Invalid Key behavior");
      } else {
        console.log(
          "⚠️ Error was different than expected authentication error",
        );
      }
    }
  } catch (error) {
    console.error("❌ specific error during verification:", error);
    process.exit(1);
  }
}

main().catch(console.error);
