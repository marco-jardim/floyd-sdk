import { describe, it, expect } from 'vitest';
import {
  generateIdempotencyKey,
  validateIdempotencyKey,
  IdempotencyManager,
} from './idempotency.js';

describe('Idempotency Utilities', () => {
  it('generates idempotency key with prefix', () => {
    const key = generateIdempotencyKey('test_');
    expect(key.startsWith('test_')).toBe(true);
    expect(key.length).toBeGreaterThan(16);
  });

  it('validates idempotency keys', () => {
    expect(validateIdempotencyKey('valid_key_1234567890')).toBe(true);
    expect(validateIdempotencyKey('short')).toBe(false);
    expect(validateIdempotencyKey('invalid key')).toBe(false);
  });

  it('manages idempotency keys', () => {
    const manager = new IdempotencyManager({
      autoGenerate: true,
      keyPrefix: 'floyd_',
    });

    const key = manager.getKey();
    expect(key).toBeDefined();
    expect(key?.startsWith('floyd_')).toBe(true);
  });

  it('uses provided key when valid', () => {
    const manager = new IdempotencyManager({ autoGenerate: true });
    const key = manager.getKey('custom_key_123456');
    expect(key).toBe('custom_key_123456');
  });

  it('throws on invalid provided key', () => {
    const manager = new IdempotencyManager({ autoGenerate: true });
    expect(() => manager.getKey('invalid')).toThrow('Invalid idempotency key');
  });
});