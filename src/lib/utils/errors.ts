/**
 * Error handling utilities for consistent error messages and handling
 */

export class AppError extends Error {
  constructor(
    message: string,
    public statusCode?: number,
    public code?: string
  ) {
    super(message);
    this.name = "AppError";
  }
}

/**
 * Parse API error responses into user-friendly messages
 */
export function parseAPIError(error: any): string {
  // Network errors
  if (error instanceof TypeError && error.message === "Failed to fetch") {
    return "Unable to connect to the server. Please check your internet connection.";
  }

  // API errors with JSON response
  if (error.response) {
    const data = error.response.data;
    if (data?.error) {
      return typeof data.error === "string" ? data.error : "An error occurred";
    }
    if (data?.message) {
      return data.message;
    }
  }

  // AppError instances
  if (error instanceof AppError) {
    return error.message;
  }

  // Generic error object
  if (error.message) {
    return error.message;
  }

  // Fallback
  return "An unexpected error occurred. Please try again.";
}

/**
 * HTTP status code error messages
 */
export function getErrorMessageForStatus(status: number): string {
  switch (status) {
    case 400:
      return "Invalid request. Please check your input and try again.";
    case 401:
      return "You are not authenticated. Please log in and try again.";
    case 403:
      return "You don't have permission to perform this action.";
    case 404:
      return "The requested resource was not found.";
    case 409:
      return "This action conflicts with existing data.";
    case 422:
      return "The provided data is invalid.";
    case 429:
      return "Too many requests. Please wait a moment and try again.";
    case 500:
      return "A server error occurred. Please try again later.";
    case 503:
      return "The service is temporarily unavailable. Please try again later.";
    default:
      return "An error occurred. Please try again.";
  }
}

/**
 * Validate and format error for user display
 */
export function formatError(error: unknown): {
  title: string;
  message: string;
  statusCode?: number;
} {
  if (error instanceof AppError) {
    return {
      title: "Error",
      message: error.message,
      statusCode: error.statusCode,
    };
  }

  if (error instanceof Error) {
    return {
      title: "Error",
      message: parseAPIError(error),
    };
  }

  if (typeof error === "string") {
    return {
      title: "Error",
      message: error,
    };
  }

  return {
    title: "Error",
    message: "An unexpected error occurred",
  };
}

/**
 * Log errors to console (can be extended to send to logging service)
 */
export function logError(error: unknown, context?: string) {
  const formattedError = formatError(error);
  console.error(`[${context || "Error"}]`, {
    ...formattedError,
    originalError: error,
    timestamp: new Date().toISOString(),
  });
}

/**
 * Create a standardized error response for API routes
 */
export function createErrorResponse(
  error: unknown,
  defaultMessage = "An error occurred"
) {
  if (error instanceof AppError) {
    return {
      error: error.message,
      code: error.code,
      statusCode: error.statusCode || 500,
    };
  }

  if (error instanceof Error) {
    return {
      error: error.message || defaultMessage,
      statusCode: 500,
    };
  }

  return {
    error: defaultMessage,
    statusCode: 500,
  };
}
