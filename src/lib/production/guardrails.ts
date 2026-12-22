import { z } from "zod";
import { AppError } from "@/lib/utils/errors";
import { productionConfig } from "@/lib/production/config";

export interface GuardrailViolation {
  code: string;
  message: string;
  details?: Record<string, unknown>;
}

function throwGuardrailError(violation: GuardrailViolation): never {
  throw new AppError(violation.message, 422, violation.code);
}

export function ensureTopNWithinGuardrail(topN: unknown) {
  const parsed = z.coerce.number().int().min(1).max(productionConfig.guardrails.maxTopN).safeParse(topN);

  if (!parsed.success) {
    throwGuardrailError({
      code: "GUARDRAIL_TOP_N_OUT_OF_RANGE",
      message: `topN must be between 1 and ${productionConfig.guardrails.maxTopN}.`,
      details: { topN },
    });
  }

  return parsed.data;
}

export function ensureCvIdWithinGuardrail(cvId: unknown) {
  const parsed = z.string().trim().min(1).max(100).safeParse(cvId);

  if (!parsed.success) {
    throwGuardrailError({
      code: "GUARDRAIL_INVALID_CV_ID",
      message: "A valid CV ID is required.",
      details: { cvId },
    });
  }

  return parsed.data;
}

export function ensureUploadFileWithinGuardrail(file: File | null) {
  if (!file) {
    throw new AppError("No file uploaded", 400, "NO_FILE");
  }

  const validTypes = new Set([
    "application/pdf",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    "text/plain",
  ]);

  if (!validTypes.has(file.type)) {
    throw new AppError(
      "Invalid file type. Please upload PDF, DOCX, or TXT.",
      400,
      "INVALID_FILE_TYPE",
    );
  }

  const maxBytes = 10 * 1024 * 1024;

  if (file.size <= 0 || file.size > maxBytes) {
    throwGuardrailError({
      code: "GUARDRAIL_FILE_SIZE_INVALID",
      message: "File size must be between 1 byte and 10 MB.",
      details: { fileSize: file.size },
    });
  }

  return file;
}

export function ensureTextWithinGuardrail(text: string, context: string) {
  const normalized = text.trim();

  if (normalized.length < productionConfig.guardrails.minCvTextLength) {
    throwGuardrailError({
      code: "GUARDRAIL_TEXT_TOO_SHORT",
      message: "Could not extract sufficient text from the file.",
      details: {
        context,
        minLength: productionConfig.guardrails.minCvTextLength,
        actualLength: normalized.length,
      },
    });
  }

  if (normalized.length > productionConfig.guardrails.maxAiInputChars) {
    throwGuardrailError({
      code: "GUARDRAIL_TEXT_TOO_LONG",
      message: "The document is too large to process safely in a single AI request.",
      details: {
        context,
        maxLength: productionConfig.guardrails.maxAiInputChars,
        actualLength: normalized.length,
      },
    });
  }

  return normalized;
}

export function ensureAiResponseWithinGuardrail<T>(
  payload: unknown,
  schema: z.ZodType<T>,
  context: string,
): T {
  const parsed = schema.safeParse(payload);

  if (!parsed.success) {
    throwGuardrailError({
      code: "GUARDRAIL_INVALID_AI_RESPONSE",
      message: `The AI response for ${context} did not match the expected schema.`,
      details: {
        context,
        issues: parsed.error.issues.map((issue) => ({
          path: issue.path.join("."),
          message: issue.message,
        })),
      },
    });
  }

  return parsed.data;
}
