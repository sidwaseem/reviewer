/**
 * Response Parser - Utilities for parsing and validating AI responses
 */

import type { JSONSchema, AIError, AIErrorType } from '../types/ai-types';

/**
 * Parse result interface
 */
export interface ParseResult<T> {
  success: boolean;
  data?: T;
  error?: string;
  repaired?: boolean;
  fallback?: boolean;
}

/**
 * Main response parsing function
 */
export async function parseAIResponse<T>(
  rawResponse: string,
  schema?: JSONSchema,
  fallbackParser?: (text: string) => T
): Promise<ParseResult<T>> {
  try {
    // Step 1: Extract JSON from response
    const jsonString = extractJSON(rawResponse);

    // Step 2: Parse JSON
    const parsed = JSON.parse(jsonString);

    // Step 3: Validate against schema if provided
    if (schema) {
      const validation = validateSchema(parsed, schema);

      if (validation.valid) {
        return { success: true, data: parsed as T };
      }

      // Step 4: Attempt repair for minor issues
      const repaired = attemptRepair(parsed, validation.errors, schema);
      if (repaired) {
        return { success: true, data: repaired as T, repaired: true };
      }

      // Step 5: Use fallback parser if available
      if (fallbackParser) {
        try {
          return { success: true, data: fallbackParser(rawResponse), fallback: true };
        } catch {
          // Fallback failed, return validation errors
        }
      }

      return { success: false, error: `Validation failed: ${validation.errors.join(', ')}` };
    }

    return { success: true, data: parsed as T };
  } catch (error) {
    // Try fallback parser if available
    if (fallbackParser) {
      try {
        return { success: true, data: fallbackParser(rawResponse), fallback: true };
      } catch {
        // Fallback also failed
      }
    }

    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown parsing error'
    };
  }
}

/**
 * Extract JSON from mixed content responses
 */
export function extractJSON(text: string): string {
  // Clean the text
  const cleaned = text.trim();

  // Pattern 1: Code block with json tag
  const codeBlockJsonMatch = cleaned.match(/```json\s*([\s\S]*?)```/);
  if (codeBlockJsonMatch) {
    return codeBlockJsonMatch[1].trim();
  }

  // Pattern 2: Generic code block
  const codeBlockMatch = cleaned.match(/```\s*([\s\S]*?)```/);
  if (codeBlockMatch) {
    const content = codeBlockMatch[1].trim();
    // Verify it looks like JSON
    if (content.startsWith('{') || content.startsWith('[')) {
      return content;
    }
  }

  // Pattern 3: Raw JSON object (find the outermost braces)
  const jsonObjectMatch = findOutermostJSON(cleaned, '{', '}');
  if (jsonObjectMatch) {
    return jsonObjectMatch;
  }

  // Pattern 4: Raw JSON array
  const jsonArrayMatch = findOutermostJSON(cleaned, '[', ']');
  if (jsonArrayMatch) {
    return jsonArrayMatch;
  }

  throw new Error('No valid JSON found in response');
}

/**
 * Find the outermost JSON structure in text
 */
function findOutermostJSON(text: string, openChar: string, closeChar: string): string | null {
  const startIndex = text.indexOf(openChar);
  if (startIndex === -1) return null;

  let depth = 0;
  let inString = false;
  let escapeNext = false;

  for (let i = startIndex; i < text.length; i++) {
    const char = text[i];

    if (escapeNext) {
      escapeNext = false;
      continue;
    }

    if (char === '\\') {
      escapeNext = true;
      continue;
    }

    if (char === '"') {
      inString = !inString;
      continue;
    }

    if (inString) continue;

    if (char === openChar) {
      depth++;
    } else if (char === closeChar) {
      depth--;
      if (depth === 0) {
        return text.substring(startIndex, i + 1);
      }
    }
  }

  return null;
}

/**
 * Validation result interface
 */
export interface ValidationResult {
  valid: boolean;
  errors: string[];
}

/**
 * Validate parsed data against JSON schema
 */
export function validateSchema(data: unknown, schema: JSONSchema): ValidationResult {
  const errors: string[] = [];

  function validate(value: unknown, schemaNode: JSONSchema, path: string): void {
    // Handle null type
    if (value === null || value === undefined) {
      const types = Array.isArray(schemaNode.type) ? schemaNode.type : [schemaNode.type];
      if (!types.includes('null') && value === null) {
        errors.push(`${path}: expected ${schemaNode.type}, got null`);
      }
      return;
    }

    // Check type
    const actualType = Array.isArray(value) ? 'array' : typeof value;
    const expectedTypes = Array.isArray(schemaNode.type) ? schemaNode.type : [schemaNode.type];

    if (!expectedTypes.includes(actualType)) {
      errors.push(`${path}: expected ${expectedTypes.join(' | ')}, got ${actualType}`);
      return;
    }

    // Check enum
    if (schemaNode.enum && !schemaNode.enum.includes(value as string)) {
      errors.push(`${path}: value must be one of [${schemaNode.enum.join(', ')}]`);
    }

    // Check number constraints
    if (typeof value === 'number') {
      if (schemaNode.minimum !== undefined && value < schemaNode.minimum) {
        errors.push(`${path}: value ${value} is less than minimum ${schemaNode.minimum}`);
      }
      if (schemaNode.maximum !== undefined && value > schemaNode.maximum) {
        errors.push(`${path}: value ${value} is greater than maximum ${schemaNode.maximum}`);
      }
    }

    // Check object properties
    if (actualType === 'object' && schemaNode.properties) {
      const obj = value as Record<string, unknown>;

      // Check required properties
      if (schemaNode.required) {
        for (const required of schemaNode.required) {
          if (!(required in obj)) {
            errors.push(`${path}: missing required property '${required}'`);
          }
        }
      }

      // Validate each property
      for (const [key, propSchema] of Object.entries(schemaNode.properties)) {
        if (key in obj) {
          validate(obj[key], propSchema, `${path}.${key}`);
        }
      }
    }

    // Check array items
    if (actualType === 'array' && schemaNode.items) {
      const arr = value as unknown[];
      arr.forEach((item, index) => {
        validate(item, schemaNode.items!, `${path}[${index}]`);
      });
    }
  }

  validate(data, schema, 'root');

  return {
    valid: errors.length === 0,
    errors
  };
}

/**
 * Attempt to repair minor issues in parsed data
 */
export function attemptRepair(
  data: unknown,
  errors: string[],
  schema: JSONSchema
): unknown | null {
  if (!data || typeof data !== 'object') return null;

  const repaired = JSON.parse(JSON.stringify(data)); // Deep clone

  for (const error of errors) {
    // Try to fix missing required properties with defaults
    const missingMatch = error.match(/missing required property '(\w+)'/);
    if (missingMatch) {
      const propName = missingMatch[1];
      const propSchema = schema.properties?.[propName];

      if (propSchema) {
        const defaultValue = getDefaultValue(propSchema);
        if (defaultValue !== undefined) {
          (repaired as Record<string, unknown>)[propName] = defaultValue;
        }
      }
    }

    // Try to fix type mismatches
    const typeMatch = error.match(/(.+): expected ([\w\s|]+), got (\w+)/);
    if (typeMatch) {
      const path = typeMatch[1];
      const expectedTypes = typeMatch[2].split(' | ').map(t => t.trim());
      const actualType = typeMatch[3];

      const converted = tryConvertType(
        getValueAtPath(repaired, path),
        actualType,
        expectedTypes
      );

      if (converted !== undefined) {
        setValueAtPath(repaired, path, converted);
      }
    }
  }

  // Re-validate repaired data
  const revalidation = validateSchema(repaired, schema);
  return revalidation.valid ? repaired : null;
}

/**
 * Get default value for a schema type
 */
function getDefaultValue(schema: JSONSchema): unknown {
  const type = Array.isArray(schema.type) ? schema.type[0] : schema.type;

  switch (type) {
    case 'string':
      return '';
    case 'number':
      return 0;
    case 'boolean':
      return false;
    case 'array':
      return [];
    case 'object':
      return {};
    case 'null':
      return null;
    default:
      return undefined;
  }
}

/**
 * Try to convert a value to an expected type
 */
function tryConvertType(value: unknown, actualType: string, expectedTypes: string[]): unknown {
  for (const expected of expectedTypes) {
    switch (expected) {
      case 'string':
        if (actualType === 'number') return String(value);
        break;
      case 'number':
        if (actualType === 'string') {
          const num = Number(value);
          if (!isNaN(num)) return num;
        }
        break;
      case 'boolean':
        if (actualType === 'string') {
          if (value === 'true') return true;
          if (value === 'false') return false;
        }
        break;
      case 'array':
        if (actualType === 'object' && !Array.isArray(value)) {
          return [value];
        }
        break;
    }
  }
  return undefined;
}

/**
 * Get value at a path like "root.property.subproperty"
 */
function getValueAtPath(obj: unknown, path: string): unknown {
  const parts = path.replace('root.', '').split('.');
  let current = obj;

  for (const part of parts) {
    if (current === null || current === undefined) return undefined;
    if (typeof current !== 'object') return undefined;

    // Handle array notation
    const arrayMatch = part.match(/(\w+)\[(\d+)\]/);
    if (arrayMatch) {
      const [, prop, index] = arrayMatch;
      current = (current as Record<string, unknown>)[prop];
      if (Array.isArray(current)) {
        current = current[parseInt(index)];
      }
    } else {
      current = (current as Record<string, unknown>)[part];
    }
  }

  return current;
}

/**
 * Set value at a path
 */
function setValueAtPath(obj: unknown, path: string, value: unknown): void {
  const parts = path.replace('root.', '').split('.');
  let current = obj as Record<string, unknown>;

  for (let i = 0; i < parts.length - 1; i++) {
    const part = parts[i];
    if (!(part in current)) {
      current[part] = {};
    }
    current = current[part] as Record<string, unknown>;
  }

  current[parts[parts.length - 1]] = value;
}

/**
 * Clean and normalize AI response text
 */
export function cleanResponseText(text: string): string {
  return text
    // Remove common AI response prefixes
    .replace(/^(Here'?s?|The|This is|I'?ve created|Below is)[\s\S]*?:\s*/i, '')
    // Remove trailing explanations
    .replace(/\n\n(Note:|Please note:|This|The above)[\s\S]*$/i, '')
    // Normalize whitespace
    .replace(/\r\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

/**
 * Extract multiple JSON objects from a response
 */
export function extractMultipleJSON(text: string): unknown[] {
  const results: unknown[] = [];
  let remaining = text;

  while (remaining.length > 0) {
    // Try to find JSON object
    const objectMatch = findOutermostJSON(remaining, '{', '}');
    if (objectMatch) {
      try {
        results.push(JSON.parse(objectMatch));
        remaining = remaining.replace(objectMatch, '');
        continue;
      } catch {
        // Not valid JSON, skip
      }
    }

    // Try to find JSON array
    const arrayMatch = findOutermostJSON(remaining, '[', ']');
    if (arrayMatch) {
      try {
        results.push(JSON.parse(arrayMatch));
        remaining = remaining.replace(arrayMatch, '');
        continue;
      } catch {
        // Not valid JSON, skip
      }
    }

    // No more JSON found
    break;
  }

  return results;
}

/**
 * Create error response
 */
export function createParseError(
  message: string,
  type: AIErrorType = 'PARSING_ERROR' as AIErrorType
): AIError {
  return {
    type,
    message,
    retryable: false
  };
}
