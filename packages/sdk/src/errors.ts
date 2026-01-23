/**
 * Custom error classes for Floyd SDK
 */

import type { ValidationErrorDetail, APIErrorResponse } from '@tormentalabs/floyd-types';

/**
 * Base error class for all Floyd SDK errors
 */
export class FloydError extends Error {
  public readonly code: string;
  public readonly statusCode: number | undefined;

  constructor(
    message: string,
    code: string,
    statusCode?: number,
    options?: ErrorOptions
  ) {
    super(message, options);
    this.name = 'FloydError';
    this.code = code;
    this.statusCode = statusCode;

    // Maintains proper stack trace in V8 environments
    if (Error.captureStackTrace) {
      Error.captureStackTrace(this, this.constructor);
    }
  }
}

/**
 * Error thrown when API request fails
 */
export class APIError extends FloydError {
  public readonly response: APIErrorResponse | undefined;

  constructor(
    message: string,
    statusCode: number,
    response?: APIErrorResponse,
    options?: ErrorOptions
  ) {
    super(message, response?.code ?? 'API_ERROR', statusCode, options);
    this.name = 'APIError';
    this.response = response;
  }

  /** Check if error is a specific status code */
  is(statusCode: number): boolean {
    return this.statusCode === statusCode;
  }

  /** Check if error is a client error (4xx) */
  get isClientError(): boolean {
    return this.statusCode !== undefined && this.statusCode >= 400 && this.statusCode < 500;
  }

  /** Check if error is a server error (5xx) */
  get isServerError(): boolean {
    return this.statusCode !== undefined && this.statusCode >= 500;
  }
}

/**
 * Error thrown when request validation fails
 */
export class ValidationError extends FloydError {
  public readonly details: ValidationErrorDetail[];

  constructor(message: string, details: ValidationErrorDetail[], options?: ErrorOptions) {
    super(message, 'VALIDATION_ERROR', 400, options);
    this.name = 'ValidationError';
    this.details = details;
  }

  /** Get all error messages as a single string */
  get messages(): string[] {
    return this.details.map((d) => d.message);
  }

  /** Check if a specific field has an error */
  hasFieldError(fieldPath: string): boolean {
    return this.details.some((d) => d.path.join('.') === fieldPath);
  }

  /** Get errors for a specific field */
  getFieldErrors(fieldPath: string): ValidationErrorDetail[] {
    return this.details.filter((d) => d.path.join('.') === fieldPath);
  }
}

/**
 * Error thrown when authentication fails
 */
export class AuthenticationError extends FloydError {
  constructor(message: string = 'Authentication failed', options?: ErrorOptions) {
    super(message, 'AUTHENTICATION_ERROR', 401, options);
    this.name = 'AuthenticationError';
  }
}

/**
 * Error thrown when authorization fails
 */
export class AuthorizationError extends FloydError {
  constructor(message: string = 'Access denied', options?: ErrorOptions) {
    super(message, 'AUTHORIZATION_ERROR', 403, options);
    this.name = 'AuthorizationError';
  }
}

/**
 * Error thrown when resource is not found
 */
export class NotFoundError extends FloydError {
  public readonly resourceType: string | undefined;
  public readonly resourceId: string | undefined;

  constructor(
    message: string = 'Resource not found',
    resourceType?: string,
    resourceId?: string,
    options?: ErrorOptions
  ) {
    super(message, 'NOT_FOUND', 404, options);
    this.name = 'NotFoundError';
    this.resourceType = resourceType;
    this.resourceId = resourceId;
  }
}

/**
 * Error thrown when rate limit is exceeded
 */
export class RateLimitError extends FloydError {
  public readonly retryAfter: number | undefined;

  constructor(message: string = 'Rate limit exceeded', retryAfter?: number, options?: ErrorOptions) {
    super(message, 'RATE_LIMIT_EXCEEDED', 429, options);
    this.name = 'RateLimitError';
    this.retryAfter = retryAfter;
  }
}

/**
 * Error thrown when request times out
 */
export class TimeoutError extends FloydError {
  public readonly timeout: number;

  constructor(timeout: number, options?: ErrorOptions) {
    super(`Request timed out after ${timeout}ms`, 'TIMEOUT', undefined, options);
    this.name = 'TimeoutError';
    this.timeout = timeout;
  }
}

/**
 * Error thrown when network request fails
 */
export class NetworkError extends FloydError {
  constructor(message: string = 'Network request failed', options?: ErrorOptions) {
    super(message, 'NETWORK_ERROR', undefined, options);
    this.name = 'NetworkError';
  }
}

/**
 * Error thrown when request is aborted
 */
export class AbortError extends FloydError {
  constructor(message: string = 'Request was aborted', options?: ErrorOptions) {
    super(message, 'ABORTED', undefined, options);
    this.name = 'AbortError';
  }
}

/**
 * Error thrown when configuration is invalid
 */
export class ConfigurationError extends FloydError {
  constructor(message: string, options?: ErrorOptions) {
    super(message, 'CONFIGURATION_ERROR', undefined, options);
    this.name = 'ConfigurationError';
  }
}

/**
 * Create appropriate error from API response
 */
export function createErrorFromResponse(
  statusCode: number,
  response?: APIErrorResponse,
  options?: ErrorOptions
): FloydError {
  const message = response?.error ?? `Request failed with status ${statusCode}`;

  switch (statusCode) {
    case 400:
      if (response?.details) {
        return new ValidationError(message, response.details, options);
      }
      return new APIError(message, statusCode, response, options);

    case 401:
      return new AuthenticationError(message, options);

    case 403:
      return new AuthorizationError(message, options);

    case 404:
      return new NotFoundError(message, undefined, undefined, options);

    case 429:
      return new RateLimitError(message, undefined, options);

    default:
      return new APIError(message, statusCode, response, options);
  }
}
