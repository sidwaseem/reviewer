# AI Integration Architecture

## Overview

This document defines the AI integration architecture for the CV Review web application. The system leverages multiple AI providers with intelligent fallback mechanisms, optimized prompts, and cost-effective strategies.

## Table of Contents

1. [Service Architecture](#service-architecture)
2. [AI Provider Configuration](#ai-provider-configuration)
3. [Feature Implementations](#feature-implementations)
4. [Prompt Engineering Strategy](#prompt-engineering-strategy)
5. [Response Parsing](#response-parsing)
6. [Error Handling & Fallbacks](#error-handling--fallbacks)
7. [Cost Optimization](#cost-optimization)
8. [Rate Limiting](#rate-limiting)
9. [Security Considerations](#security-considerations)

---

## Service Architecture

### High-Level Architecture

```
+------------------+     +-------------------+     +------------------+
|                  |     |                   |     |                  |
|   CV Upload      +---->+   AI Service      +---->+   AI Providers   |
|   Interface      |     |   Layer           |     |                  |
|                  |     |                   |     +------------------+
+------------------+     +--------+----------+     | OpenAI GPT-4     |
                                  |                | Claude API       |
                                  |                | Local LLM        |
                                  v                +------------------+
                         +--------+----------+
                         |                   |
                         |   Response        |
                         |   Parser          |
                         |                   |
                         +--------+----------+
                                  |
                                  v
                         +--------+----------+
                         |                   |
                         |   Database        |
                         |   Storage         |
                         |                   |
                         +-------------------+
```

### Component Diagram

```
src/lib/ai/
├── services/
│   ├── ai-service.ts          # Main AI service orchestrator
│   ├── openai-provider.ts     # OpenAI GPT-4 implementation
│   ├── anthropic-provider.ts  # Claude API implementation
│   ├── local-llm-provider.ts  # Local LLM (Ollama) implementation
│   └── provider-factory.ts    # Provider selection & fallback logic
├── prompts/
│   ├── cv-parsing.ts          # CV parsing prompts
│   ├── skills-extraction.ts   # Skills extraction prompts
│   ├── cv-analysis.ts         # CV analysis & feedback prompts
│   ├── job-matching.ts        # Job matching prompts
│   └── job-description.ts     # Job description generation prompts
├── types/
│   ├── ai-types.ts            # Type definitions
│   ├── cv-types.ts            # CV-related types
│   └── job-types.ts           # Job-related types
└── utils/
    ├── response-parser.ts     # Response parsing utilities
    ├── rate-limiter.ts        # Rate limiting implementation
    ├── cost-tracker.ts        # Cost tracking & optimization
    └── retry-handler.ts       # Retry logic with exponential backoff
```

---

## AI Provider Configuration

### Provider Hierarchy

| Priority | Provider     | Model              | Use Case                    | Cost/1K tokens |
|----------|--------------|--------------------|-----------------------------|----------------|
| 1        | OpenAI       | GPT-4 Turbo        | Primary - Complex analysis  | $0.01-0.03     |
| 2        | Anthropic    | Claude 3.5 Sonnet  | Fallback - High quality     | $0.003-0.015   |
| 3        | Local LLM    | Llama 3 / Mistral  | Cost savings - Simple tasks | Free           |

### Environment Configuration

```typescript
// Environment variables required
interface AIConfig {
  // OpenAI Configuration
  OPENAI_API_KEY: string;
  OPENAI_ORG_ID?: string;
  OPENAI_MODEL: string; // default: 'gpt-4-turbo-preview'

  // Anthropic Configuration
  ANTHROPIC_API_KEY: string;
  ANTHROPIC_MODEL: string; // default: 'claude-3-5-sonnet-20241022'

  // Local LLM Configuration
  LOCAL_LLM_ENABLED: boolean;
  LOCAL_LLM_ENDPOINT: string; // default: 'http://localhost:11434'
  LOCAL_LLM_MODEL: string; // default: 'llama3:8b'

  // Feature Flags
  AI_FALLBACK_ENABLED: boolean;
  AI_COST_TRACKING_ENABLED: boolean;
  AI_RATE_LIMIT_PER_MINUTE: number; // default: 60
}
```

### Provider Selection Logic

```typescript
// Provider selection based on task complexity and cost constraints
function selectProvider(task: AITask): AIProvider {
  const complexity = calculateComplexity(task);
  const budget = getRemainingBudget();

  // High complexity tasks -> GPT-4
  if (complexity > 0.7 && budget > threshold) {
    return providers.openai;
  }

  // Medium complexity or budget constraints -> Claude
  if (complexity > 0.4 || budget < threshold) {
    return providers.anthropic;
  }

  // Simple tasks or local-first mode -> Local LLM
  if (config.LOCAL_LLM_ENABLED && complexity < 0.4) {
    return providers.localLLM;
  }

  return providers.openai; // Default fallback
}
```

---

## Feature Implementations

### 1. CV Parsing

**Purpose**: Extract structured data from uploaded CVs (PDF, DOCX, plain text)

**Input**: Raw CV text content
**Output**: Structured CV data object

```typescript
interface ParsedCV {
  personalInfo: {
    fullName: string;
    email: string;
    phone?: string;
    location?: string;
    linkedIn?: string;
    portfolio?: string;
  };
  summary?: string;
  experience: WorkExperience[];
  education: Education[];
  skills: string[];
  certifications?: Certification[];
  languages?: Language[];
  projects?: Project[];
  rawText: string;
  parseConfidence: number; // 0-1 confidence score
}
```

**Provider Recommendation**: OpenAI GPT-4 (best at structured extraction)

### 2. Skills Extraction

**Purpose**: Identify and categorize technical and soft skills

**Input**: Parsed CV data or raw text
**Output**: Categorized skills with proficiency levels

```typescript
interface ExtractedSkills {
  technical: {
    programming: Skill[];
    frameworks: Skill[];
    databases: Skill[];
    tools: Skill[];
    cloud: Skill[];
    other: Skill[];
  };
  soft: {
    leadership: Skill[];
    communication: Skill[];
    problemSolving: Skill[];
    other: Skill[];
  };
  domain: Skill[]; // Industry-specific skills
  overallStrength: 'junior' | 'mid' | 'senior' | 'expert';
}

interface Skill {
  name: string;
  category: string;
  proficiency: 'beginner' | 'intermediate' | 'advanced' | 'expert';
  yearsOfExperience?: number;
  confidence: number; // AI confidence in extraction
}
```

**Provider Recommendation**: Claude (excellent at nuanced categorization)

### 3. CV Analysis

**Purpose**: Provide comprehensive feedback and scoring

**Input**: Parsed CV data
**Output**: Analysis report with scores and recommendations

```typescript
interface CVAnalysis {
  overallScore: number; // 0-100
  sections: {
    formatting: SectionScore;
    content: SectionScore;
    experience: SectionScore;
    skills: SectionScore;
    education: SectionScore;
    impact: SectionScore;
  };
  strengths: string[];
  improvements: Improvement[];
  atsCompatibility: {
    score: number;
    issues: string[];
    recommendations: string[];
  };
  industryFit: {
    bestFit: string[];
    potentialFit: string[];
  };
}

interface SectionScore {
  score: number;
  feedback: string;
  suggestions: string[];
}

interface Improvement {
  area: string;
  priority: 'high' | 'medium' | 'low';
  current: string;
  suggested: string;
  impact: string;
}
```

**Provider Recommendation**: GPT-4 (comprehensive analysis capabilities)

### 4. Job Matching

**Purpose**: Match CVs to relevant job opportunities

**Input**: CV data + Job descriptions
**Output**: Match scores with detailed reasoning

```typescript
interface JobMatch {
  jobId: string;
  matchScore: number; // 0-100
  breakdown: {
    skillsMatch: number;
    experienceMatch: number;
    educationMatch: number;
    locationMatch: number;
    salaryFit?: number;
  };
  matchedSkills: string[];
  missingSkills: string[];
  transferableSkills: string[];
  recommendation: 'strong' | 'good' | 'potential' | 'weak';
  reasoning: string;
  interviewTips?: string[];
}
```

**Provider Recommendation**: Claude (excellent reasoning for comparisons)

### 5. Job Description Generator

**Purpose**: Create professional job postings from requirements

**Input**: Job requirements and company info
**Output**: Complete, optimized job description

```typescript
interface JobDescriptionInput {
  title: string;
  department?: string;
  level: 'entry' | 'mid' | 'senior' | 'lead' | 'executive';
  requiredSkills: string[];
  preferredSkills?: string[];
  responsibilities: string[];
  qualifications: string[];
  benefits?: string[];
  salary?: { min: number; max: number; currency: string };
  location: string;
  remote?: 'onsite' | 'hybrid' | 'remote';
  companyDescription?: string;
  culture?: string[];
}

interface GeneratedJobDescription {
  title: string;
  formattedDescription: string;
  sections: {
    overview: string;
    responsibilities: string[];
    requirements: string[];
    niceToHave: string[];
    benefits: string[];
    aboutCompany: string;
    applicationProcess?: string;
  };
  seoKeywords: string[];
  estimatedSalaryRange?: string;
  inclusivityScore: number; // Bias detection score
}
```

**Provider Recommendation**: GPT-4 (best for creative professional writing)

---

## Prompt Engineering Strategy

### Prompt Design Principles

1. **Structured Output**: Use JSON schema definitions for consistent parsing
2. **Few-Shot Learning**: Include examples for complex tasks
3. **Chain of Thought**: Break down complex analysis into steps
4. **Role Definition**: Clear system prompts defining AI behavior
5. **Constraint Specification**: Explicit output format and length limits

### Prompt Template Structure

```typescript
interface PromptTemplate {
  systemPrompt: string;      // Defines AI role and behavior
  userPromptTemplate: string; // Template with {{variables}}
  examples?: Example[];       // Few-shot examples
  outputSchema: JSONSchema;   // Expected output structure
  maxTokens: number;          // Output token limit
  temperature: number;        // 0-1, lower = more deterministic
}
```

### Temperature Guidelines

| Task Type              | Temperature | Rationale                        |
|------------------------|-------------|----------------------------------|
| CV Parsing             | 0.1         | Deterministic extraction         |
| Skills Extraction      | 0.2         | Consistent categorization        |
| CV Analysis            | 0.4         | Balanced analysis with insights  |
| Job Matching           | 0.3         | Consistent scoring               |
| Job Description Gen    | 0.7         | Creative professional writing    |

---

## Response Parsing

### Parsing Strategy

```typescript
// Response parsing with validation
async function parseAIResponse<T>(
  rawResponse: string,
  schema: JSONSchema,
  fallbackParser?: (text: string) => T
): Promise<ParseResult<T>> {
  try {
    // Step 1: Extract JSON from response
    const jsonString = extractJSON(rawResponse);

    // Step 2: Parse JSON
    const parsed = JSON.parse(jsonString);

    // Step 3: Validate against schema
    const validation = validateSchema(parsed, schema);

    if (validation.valid) {
      return { success: true, data: parsed as T };
    }

    // Step 4: Attempt repair for minor issues
    const repaired = attemptRepair(parsed, validation.errors);
    if (repaired) {
      return { success: true, data: repaired as T, repaired: true };
    }

    // Step 5: Use fallback parser if available
    if (fallbackParser) {
      return { success: true, data: fallbackParser(rawResponse), fallback: true };
    }

    return { success: false, error: validation.errors };
  } catch (error) {
    return { success: false, error: error.message };
  }
}
```

### JSON Extraction Patterns

```typescript
// Extract JSON from mixed content responses
function extractJSON(text: string): string {
  // Pattern 1: Code block JSON
  const codeBlockMatch = text.match(/```(?:json)?\s*([\s\S]*?)```/);
  if (codeBlockMatch) return codeBlockMatch[1].trim();

  // Pattern 2: Raw JSON object
  const jsonMatch = text.match(/\{[\s\S]*\}/);
  if (jsonMatch) return jsonMatch[0];

  // Pattern 3: JSON array
  const arrayMatch = text.match(/\[[\s\S]*\]/);
  if (arrayMatch) return arrayMatch[0];

  throw new Error('No valid JSON found in response');
}
```

---

## Error Handling & Fallbacks

### Error Categories

```typescript
enum AIErrorType {
  RATE_LIMIT = 'RATE_LIMIT',
  QUOTA_EXCEEDED = 'QUOTA_EXCEEDED',
  INVALID_RESPONSE = 'INVALID_RESPONSE',
  NETWORK_ERROR = 'NETWORK_ERROR',
  TIMEOUT = 'TIMEOUT',
  CONTENT_FILTER = 'CONTENT_FILTER',
  MODEL_UNAVAILABLE = 'MODEL_UNAVAILABLE',
  PARSING_ERROR = 'PARSING_ERROR'
}
```

### Fallback Strategy

```typescript
class AIServiceWithFallback {
  private providers: AIProvider[] = [
    openAIProvider,
    anthropicProvider,
    localLLMProvider
  ];

  async execute<T>(task: AITask): Promise<T> {
    let lastError: Error;

    for (const provider of this.providers) {
      try {
        // Check provider health
        if (!await provider.isHealthy()) {
          continue;
        }

        // Execute with timeout
        const result = await withTimeout(
          provider.execute(task),
          task.timeout || 30000
        );

        // Track success for provider scoring
        this.trackSuccess(provider.name, task.type);

        return result;
      } catch (error) {
        lastError = error;

        // Log failure for monitoring
        this.trackFailure(provider.name, task.type, error);

        // Check if error is retryable
        if (!this.isRetryable(error)) {
          throw error;
        }
      }
    }

    throw new AIServiceError(
      'All providers failed',
      AIErrorType.MODEL_UNAVAILABLE,
      lastError
    );
  }
}
```

### Retry Configuration

```typescript
const retryConfig = {
  maxAttempts: 3,
  initialDelay: 1000,      // 1 second
  maxDelay: 30000,         // 30 seconds
  backoffMultiplier: 2,

  // Retry only for these error types
  retryableErrors: [
    AIErrorType.RATE_LIMIT,
    AIErrorType.NETWORK_ERROR,
    AIErrorType.TIMEOUT,
    AIErrorType.MODEL_UNAVAILABLE
  ]
};
```

---

## Cost Optimization

### Cost Tracking

```typescript
interface CostMetrics {
  totalTokensUsed: number;
  inputTokens: number;
  outputTokens: number;
  estimatedCost: number;
  byProvider: {
    [provider: string]: {
      requests: number;
      tokens: number;
      cost: number;
    };
  };
  byFeature: {
    [feature: string]: {
      requests: number;
      tokens: number;
      cost: number;
    };
  };
}
```

### Optimization Strategies

1. **Prompt Compression**
   ```typescript
   // Compress CV text while preserving key information
   function compressInput(text: string, maxTokens: number): string {
     // Remove excessive whitespace
     // Truncate less important sections
     // Use abbreviations for common terms
   }
   ```

2. **Caching Layer**
   ```typescript
   // Cache identical or similar requests
   const cacheConfig = {
     enabled: true,
     ttl: 3600,           // 1 hour
     maxSize: 1000,       // Max cached items
     similarityThreshold: 0.95 // For semantic caching
   };
   ```

3. **Batch Processing**
   ```typescript
   // Batch multiple CVs for analysis
   async function batchAnalyze(cvs: CV[]): Promise<Analysis[]> {
     // Group similar CVs
     // Process in batches of 5
     // Use bulk pricing when available
   }
   ```

4. **Model Selection by Task**
   ```typescript
   // Use cheaper models for simpler tasks
   const modelByTask = {
     cvParsing: 'gpt-4-turbo',           // Needs accuracy
     skillsExtraction: 'gpt-3.5-turbo',  // Can use cheaper model
     cvAnalysis: 'gpt-4-turbo',          // Needs quality
     jobMatching: 'claude-3-haiku',      // Fast comparison
     jobDescription: 'gpt-4-turbo'       // Needs creativity
   };
   ```

### Monthly Budget Controls

```typescript
const budgetConfig = {
  monthlyLimit: 500,        // $500/month
  alertThreshold: 0.8,      // Alert at 80%
  hardLimit: true,          // Stop at limit
  fallbackOnLimit: true,    // Use local LLM when limit reached

  perUserLimit: {
    free: 10,               // 10 analyses/month
    pro: 100,               // 100 analyses/month
    enterprise: 'unlimited'
  }
};
```

---

## Rate Limiting

### Implementation

```typescript
class RateLimiter {
  private windows: Map<string, TokenBucket> = new Map();

  constructor(private config: RateLimitConfig) {}

  async acquire(key: string): Promise<void> {
    const bucket = this.getOrCreateBucket(key);

    if (!bucket.tryAcquire()) {
      const waitTime = bucket.getWaitTime();

      if (waitTime > this.config.maxWait) {
        throw new RateLimitError(`Rate limit exceeded for ${key}`);
      }

      await sleep(waitTime);
      return this.acquire(key);
    }
  }

  getStatus(key: string): RateLimitStatus {
    const bucket = this.windows.get(key);
    return {
      remaining: bucket?.getRemaining() ?? this.config.limit,
      resetAt: bucket?.getResetTime() ?? Date.now(),
      limit: this.config.limit
    };
  }
}
```

### Rate Limit Configuration

```typescript
const rateLimitConfig = {
  // Per-provider limits
  openai: {
    requestsPerMinute: 60,
    tokensPerMinute: 90000,
    requestsPerDay: 10000
  },
  anthropic: {
    requestsPerMinute: 50,
    tokensPerMinute: 100000,
    requestsPerDay: 5000
  },

  // Per-user limits
  user: {
    requestsPerMinute: 10,
    requestsPerHour: 100,
    requestsPerDay: 500
  },

  // Per-IP limits (for abuse prevention)
  ip: {
    requestsPerMinute: 20,
    requestsPerHour: 200
  }
};
```

### Headers for Client Rate Limiting

```typescript
// Return rate limit info in response headers
function setRateLimitHeaders(res: Response, status: RateLimitStatus) {
  res.setHeader('X-RateLimit-Limit', status.limit);
  res.setHeader('X-RateLimit-Remaining', status.remaining);
  res.setHeader('X-RateLimit-Reset', status.resetAt);
}
```

---

## Security Considerations

### Input Sanitization

```typescript
// Sanitize CV content before sending to AI
function sanitizeInput(content: string): string {
  // Remove potential injection attempts
  // Strip HTML/script tags
  // Remove excessive special characters
  // Limit input length
}
```

### PII Handling

```typescript
// Options for PII handling
interface PIIConfig {
  detectPII: boolean;
  redactBeforeAI: boolean;    // Redact PII before sending to AI
  rehydrateAfter: boolean;    // Restore PII in results
  storeRedacted: boolean;     // Store only redacted versions

  piiTypes: {
    email: boolean;
    phone: boolean;
    address: boolean;
    ssn: boolean;
    dateOfBirth: boolean;
  };
}
```

### API Key Security

```typescript
// Never expose API keys to client
// Use server-side proxy for all AI calls
// Rotate keys periodically
// Monitor for unusual usage patterns
```

---

## Monitoring & Observability

### Metrics to Track

```typescript
interface AIMetrics {
  // Performance
  latency: {
    p50: number;
    p95: number;
    p99: number;
  };

  // Reliability
  successRate: number;
  errorRate: number;
  fallbackRate: number;

  // Quality
  parseSuccessRate: number;
  userSatisfactionScore: number;

  // Cost
  dailyCost: number;
  costPerRequest: number;
  tokenEfficiency: number;
}
```

### Logging Strategy

```typescript
// Log all AI interactions for debugging and improvement
interface AIRequestLog {
  requestId: string;
  timestamp: Date;
  provider: string;
  model: string;
  feature: string;
  inputTokens: number;
  outputTokens: number;
  latencyMs: number;
  success: boolean;
  error?: string;
  cost: number;
}
```

---

## Implementation Roadmap

### Phase 1: Core Infrastructure (Week 1)
- [ ] Set up AI service layer
- [ ] Implement OpenAI provider
- [ ] Implement response parser
- [ ] Add rate limiting
- [ ] Create type definitions

### Phase 2: Primary Features (Week 2)
- [ ] CV parsing prompts and implementation
- [ ] Skills extraction prompts and implementation
- [ ] CV analysis prompts and implementation

### Phase 3: Advanced Features (Week 3)
- [ ] Job matching implementation
- [ ] Job description generator
- [ ] Anthropic fallback provider

### Phase 4: Optimization (Week 4)
- [ ] Local LLM integration
- [ ] Caching layer
- [ ] Cost tracking dashboard
- [ ] Performance optimization

---

## Appendix: Environment Variables

```bash
# Required
OPENAI_API_KEY=sk-...
ANTHROPIC_API_KEY=sk-ant-...

# Optional
OPENAI_ORG_ID=org-...
OPENAI_MODEL=gpt-4-turbo-preview
ANTHROPIC_MODEL=claude-3-5-sonnet-20241022

# Local LLM (Optional)
LOCAL_LLM_ENABLED=false
LOCAL_LLM_ENDPOINT=http://localhost:11434
LOCAL_LLM_MODEL=llama3:8b

# Feature Flags
AI_FALLBACK_ENABLED=true
AI_COST_TRACKING_ENABLED=true
AI_RATE_LIMIT_PER_MINUTE=60
AI_MONTHLY_BUDGET=500
```
