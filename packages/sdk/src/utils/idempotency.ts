/**
 * Idempotency key generation and management
 */

import type { IdempotencyConfig } from '@tormentalabs/floyd-types';

/** Default idempotency configuration */
export const DEFAULT_IDEMPOTENCY_CONFIG: Required<IdempotencyConfig> = {
  autoGenerate: true,
  headerName: 'Idempotency-Key',
  keyPrefix: 'floyd_',
};

/**
 * Generate a unique idempotency key
 * Uses crypto.randomUUID for secure random generation
 */
export function generateIdempotencyKey(prefix: string = 'floyd_'): string {
  const uuid = crypto.randomUUID();
  const timestamp = Date.now().toString(36);
  return `${prefix}${timestamp}_${uuid.replace(/-/g, '')}`;
}

/**
 * Validate an idempotency key format
 * - Must be 16-64 characters
 * - Must be alphanumeric with _ and -
 */
export function validateIdempotencyKey(key: string): boolean {
  if (key.length < 16 || key.length > 64) {
    return false;
  }
  return /^[a-zA-Z0-9_-]+$/.test(key);
}

/**
 * Idempotency key manager for tracking keys per request
 */
export class IdempotencyManager {
  private config: Required<IdempotencyConfig>;
  private usedKeys: Map<string, { timestamp: number; requestId: string }> = new Map();
  private readonly maxAge = 24 * 60 * 60 * 1000; // 24 hours

  constructor(config: IdempotencyConfig = {}) {
    this.config = { ...DEFAULT_IDEMPOTENCY_CONFIG, ...config };
  }

  /**
   * Get or generate an idempotency key for a request
   */
  getKey(providedKey?: string, requestId?: string): string | undefined {
    // Use provided key if valid
    if (providedKey !== undefined) {
      if (!validateIdempotencyKey(providedKey)) {
        throw new Error(
          `Invalid idempotency key: ${providedKey}. Must be 16-64 alphanumeric characters.`
        );
      }
      return providedKey;
    }

    // Auto-generate if enabled
    if (this.config.autoGenerate) {
      const key = generateIdempotencyKey(this.config.keyPrefix);
      if (requestId) {
        this.usedKeys.set(key, { timestamp: Date.now(), requestId });
      }
      return key;
    }

    return undefined;
  }

  /**
   * Get the header name for idempotency key
   */
  get headerName(): string {
    return this.config.headerName;
  }

  /**
   * Clean up expired keys from memory
   */
  cleanup(): void {
    const now = Date.now();
    for (const [key, value] of this.usedKeys) {
      if (now - value.timestamp > this.maxAge) {
        this.usedKeys.delete(key);
      }
    }
  }

  /**
   * Clear all tracked keys
   */
  clear(): void {
    this.usedKeys.clear();
  }
}
