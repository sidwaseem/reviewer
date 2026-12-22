const TRUE_VALUES = new Set(["1", "true", "yes", "on"]);

function parseBoolean(value: string | undefined, fallback = false): boolean {
  if (!value) {
    return fallback;
  }

  return TRUE_VALUES.has(value.toLowerCase());
}

function parseNumber(value: string | undefined, fallback: number): number {
  if (!value) {
    return fallback;
  }

  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

export const productionConfig = {
  appEnv: process.env.APP_ENV || process.env.NODE_ENV || "development",
  reporting: {
    enabled: parseBoolean(process.env.PRODUCTION_REPORTING_ENABLED, true),
    sampleRate: parseNumber(process.env.PRODUCTION_REPORTING_SAMPLE_RATE, 1),
  },
  errorTracking: {
    enabled: parseBoolean(process.env.ERROR_TRACKING_ENABLED, true),
    exposeDetails: parseBoolean(process.env.ERROR_TRACKING_EXPOSE_DETAILS, false),
  },
  guardrails: {
    maxAiInputChars: parseNumber(process.env.GUARDRAILS_MAX_AI_INPUT_CHARS, 25000),
    minCvTextLength: parseNumber(process.env.GUARDRAILS_MIN_CV_TEXT_LENGTH, 50),
    maxTopN: parseNumber(process.env.GUARDRAILS_MAX_MATCH_TOP_N, 25),
  },
  evals: {
    passThreshold: parseNumber(process.env.EVALS_PASS_THRESHOLD, 0.8),
  },
} as const;

export function isProductionLikeEnvironment() {
  return productionConfig.appEnv === "production" || productionConfig.appEnv === "staging";
}
