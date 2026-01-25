/**
 * Formatting utilities for the application
 */

/**
 * Format a score to 2 decimal places
 * Handles null, undefined, strings, and numbers
 */
export function formatScore(value: any, decimals: number = 2): string {
  if (value === null || value === undefined) return "0.00";

  const num = typeof value === "string" ? parseFloat(value) : value;

  if (isNaN(num)) return "0.00";

  return num.toFixed(decimals);
}

/**
 * Format a percentage with % symbol
 */
export function formatPercent(value: any, decimals: number = 2): string {
  return `${formatScore(value, decimals)}%`;
}

/**
 * Round a number to specified decimal places
 */
export function roundTo(value: number, decimals: number = 2): number {
  const factor = Math.pow(10, decimals);
  return Math.round(value * factor) / factor;
}

/**
 * Normalize a score to 0-100 scale
 * Handles both 0-1 and 0-100 inputs
 */
export function normalizeScore(value: any): number {
  if (value === null || value === undefined) return 0;

  const num = typeof value === "string" ? parseFloat(value) : value;

  if (isNaN(num)) return 0;

  // If value is between 0 and 1 (exclusive of 1 to handle edge case), multiply by 100
  if (num > 0 && num <= 1) {
    return roundTo(num * 100, 2);
  }

  return roundTo(num, 2);
}

/**
 * Format file size in human readable format
 */
export function formatFileSize(bytes: number): string {
  if (bytes === 0) return "0 Bytes";

  const k = 1024;
  const sizes = ["Bytes", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));

  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(2))} ${sizes[i]}`;
}

/**
 * Format date to localized string
 */
export function formatDate(date: Date | string, options?: Intl.DateTimeFormatOptions): string {
  const d = typeof date === "string" ? new Date(date) : date;

  return d.toLocaleDateString(undefined, options || {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}
