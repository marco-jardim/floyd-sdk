/**
 * Retry utilities with exponential backoff
 */

import type { RetryConfig } from '@tormentalabs/floyd-types';
import { RateLimitError } from '../errors.js';

/** Default retry configuration */
export const DEFAULT_RETRY_CONFIG: Required<RetryConfig> = {
  maxAttempts: 3,
  backoff: 'exponential',
  initialDelay: 1000,
  maxDelay: 30000,
  retryOn: [429, 500, 502, 503, 504],
};

/** Calculate delay for a retry attempt */
export function calculateDelay(
  attempt: number,
  config: Required<RetryConfig>,
  retryAfter?: number
): number {
  // Honor Retry-After header if present
  if (retryAfter !== undefined) {
    return Math.min(retryAfter * 1000, config.maxDelay);
  }

  let delay: number;

  switch (config.backoff) {
    case 'exponential':
      delay = config.initialDelay * Math.pow(2, attempt - 1);
      break;
    case 'linear':
      delay = config.initialDelay * attempt;
      break;
    case 'fixed':
    default:
      delay = config.initialDelay;
      break;
  }

  // Add jitter (±10%)
  const jitter = delay * 0.1 * (Math.random() * 2 - 1);
  delay = Math.round(delay + jitter);

  return Math.min(delay, config.maxDelay);
}

/** Check if a status code should trigger a retry */
export function shouldRetry(statusCode: number, config: Required<RetryConfig>): boolean {
  return config.retryOn.includes(statusCode);
}

/** Sleep for a specified duration */
export function sleep(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(signal.reason);
      return;
    }

    const timeoutId = setTimeout(resolve, ms);

    signal?.addEventListener('abort', () => {
      clearTimeout(timeoutId);
      reject(signal.reason);
    });
  });
}

/** Retry a function with exponential backoff */
export async function withRetry<T>(
  fn: () => Promise<T>,
  config: RetryConfig = {},
  signal?: AbortSignal
): Promise<T> {
  const fullConfig: Required<RetryConfig> = { ...DEFAULT_RETRY_CONFIG, ...config };
  let lastError: Error | undefined;

  for (let attempt = 1; attempt <= fullConfig.maxAttempts; attempt++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error as Error;

      // Don't retry if aborted
      if (signal?.aborted) {
        throw error;
      }

      // Check if we should retry
      const statusCode = (error as { statusCode?: number }).statusCode;
      if (statusCode === undefined || !shouldRetry(statusCode, fullConfig)) {
        throw error;
      }

      // Don't retry if this was the last attempt
      if (attempt === fullConfig.maxAttempts) {
        throw error;
      }

      // Calculate delay
      const retryAfter =
        error instanceof RateLimitError ? error.retryAfter : undefined;
      const delay = calculateDelay(attempt, fullConfig, retryAfter);

      // Wait before retrying
      await sleep(delay, signal);
    }
  }

  throw lastError;
}
