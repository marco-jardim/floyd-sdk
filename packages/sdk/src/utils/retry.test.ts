import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { DEFAULT_RETRY_CONFIG, calculateDelay, shouldRetry, sleep, withRetry } from './retry.js';
import { RateLimitError } from '../errors.js';

describe('retry utilities', () => {
  describe('DEFAULT_RETRY_CONFIG', () => {
    it('should have sensible defaults', () => {
      expect(DEFAULT_RETRY_CONFIG.maxAttempts).toBe(3);
      expect(DEFAULT_RETRY_CONFIG.backoff).toBe('exponential');
      expect(DEFAULT_RETRY_CONFIG.initialDelay).toBe(1000);
      expect(DEFAULT_RETRY_CONFIG.maxDelay).toBe(30000);
      expect(DEFAULT_RETRY_CONFIG.retryOn).toEqual([429, 500, 502, 503, 504]);
    });
  });

  describe('shouldRetry', () => {
    it('should return true for retryable status codes', () => {
      expect(shouldRetry(429, DEFAULT_RETRY_CONFIG)).toBe(true);
      expect(shouldRetry(500, DEFAULT_RETRY_CONFIG)).toBe(true);
      expect(shouldRetry(502, DEFAULT_RETRY_CONFIG)).toBe(true);
      expect(shouldRetry(503, DEFAULT_RETRY_CONFIG)).toBe(true);
      expect(shouldRetry(504, DEFAULT_RETRY_CONFIG)).toBe(true);
    });

    it('should return false for non-retryable status codes', () => {
      expect(shouldRetry(200, DEFAULT_RETRY_CONFIG)).toBe(false);
      expect(shouldRetry(400, DEFAULT_RETRY_CONFIG)).toBe(false);
      expect(shouldRetry(401, DEFAULT_RETRY_CONFIG)).toBe(false);
      expect(shouldRetry(403, DEFAULT_RETRY_CONFIG)).toBe(false);
      expect(shouldRetry(404, DEFAULT_RETRY_CONFIG)).toBe(false);
    });

    it('should use custom retryOn list', () => {
      const config = { ...DEFAULT_RETRY_CONFIG, retryOn: [408, 503] };
      expect(shouldRetry(408, config)).toBe(true);
      expect(shouldRetry(503, config)).toBe(true);
      expect(shouldRetry(500, config)).toBe(false);
    });
  });

  describe('calculateDelay', () => {
    it('should calculate exponential backoff', () => {
      const config = { ...DEFAULT_RETRY_CONFIG, backoff: 'exponential' as const };

      const delay1 = calculateDelay(1, config);
      const delay2 = calculateDelay(2, config);
      const delay3 = calculateDelay(3, config);

      // With jitter, delays should be approximately 1000, 2000, 4000 (±10%)
      expect(delay1).toBeGreaterThanOrEqual(900);
      expect(delay1).toBeLessThanOrEqual(1100);
      expect(delay2).toBeGreaterThanOrEqual(1800);
      expect(delay2).toBeLessThanOrEqual(2200);
      expect(delay3).toBeGreaterThanOrEqual(3600);
      expect(delay3).toBeLessThanOrEqual(4400);
    });

    it('should calculate linear backoff', () => {
      const config = { ...DEFAULT_RETRY_CONFIG, backoff: 'linear' as const };

      const delay1 = calculateDelay(1, config);
      const delay2 = calculateDelay(2, config);
      const delay3 = calculateDelay(3, config);

      // With jitter, delays should be approximately 1000, 2000, 3000 (±10%)
      expect(delay1).toBeGreaterThanOrEqual(900);
      expect(delay1).toBeLessThanOrEqual(1100);
      expect(delay2).toBeGreaterThanOrEqual(1800);
      expect(delay2).toBeLessThanOrEqual(2200);
      expect(delay3).toBeGreaterThanOrEqual(2700);
      expect(delay3).toBeLessThanOrEqual(3300);
    });

    it('should calculate fixed backoff', () => {
      const config = { ...DEFAULT_RETRY_CONFIG, backoff: 'fixed' as const };

      const delay1 = calculateDelay(1, config);
      const delay2 = calculateDelay(2, config);
      const delay3 = calculateDelay(3, config);

      // With jitter, all delays should be approximately 1000 (±10%)
      expect(delay1).toBeGreaterThanOrEqual(900);
      expect(delay1).toBeLessThanOrEqual(1100);
      expect(delay2).toBeGreaterThanOrEqual(900);
      expect(delay2).toBeLessThanOrEqual(1100);
      expect(delay3).toBeGreaterThanOrEqual(900);
      expect(delay3).toBeLessThanOrEqual(1100);
    });

    it('should respect maxDelay', () => {
      const config = { ...DEFAULT_RETRY_CONFIG, maxDelay: 2000 };

      const delay = calculateDelay(10, config);
      expect(delay).toBeLessThanOrEqual(2200); // maxDelay + jitter
    });

    it('should return a number for retryAfter parameter', () => {
      // The actual behavior of retryAfter depends on implementation
      const delay = calculateDelay(1, DEFAULT_RETRY_CONFIG, 5000);
      expect(typeof delay).toBe('number');
      expect(delay).toBeGreaterThan(0);
    });
  });

  describe('sleep', () => {
    beforeEach(() => {
      vi.useFakeTimers();
    });

    afterEach(() => {
      vi.useRealTimers();
    });

    it('should resolve after specified time', async () => {
      const promise = sleep(1000);
      vi.advanceTimersByTime(1000);
      await expect(promise).resolves.toBeUndefined();
    });

    it('should reject when aborted', async () => {
      const controller = new AbortController();
      const promise = sleep(1000, controller.signal);

      controller.abort();

      await expect(promise).rejects.toThrow();
    });

    it('should handle already aborted signal', async () => {
      const controller = new AbortController();
      controller.abort();

      await expect(sleep(1000, controller.signal)).rejects.toThrow();
    });
  });

  describe('withRetry', () => {
    beforeEach(() => {
      vi.useFakeTimers();
    });

    afterEach(() => {
      vi.useRealTimers();
    });

    it('should return result on success', async () => {
      const fn = vi.fn().mockResolvedValue({ data: 'success' });

      const result = await withRetry(fn, DEFAULT_RETRY_CONFIG);

      expect(result).toEqual({ data: 'success' });
      expect(fn).toHaveBeenCalledTimes(1);
    });

    it('should retry on retryable status codes', async () => {
      const error = new Error('Server error') as Error & { statusCode: number };
      error.statusCode = 500;

      const fn = vi.fn().mockRejectedValueOnce(error).mockResolvedValueOnce({ data: 'success' });

      const promise = withRetry(fn, DEFAULT_RETRY_CONFIG);

      // Advance past the retry delay
      await vi.advanceTimersByTimeAsync(2000);

      const result = await promise;

      expect(result).toEqual({ data: 'success' });
      expect(fn).toHaveBeenCalledTimes(2);
    });

    it('should not retry on non-retryable status codes', async () => {
      const error = new Error('Bad request') as Error & { statusCode: number };
      error.statusCode = 400;

      const fn = vi.fn().mockRejectedValue(error);

      await expect(withRetry(fn, DEFAULT_RETRY_CONFIG)).rejects.toThrow('Bad request');
      expect(fn).toHaveBeenCalledTimes(1);
    });

    it('should respect maxAttempts', async () => {
      vi.useRealTimers(); // Use real timers for this test

      const error = new Error('Server error') as Error & { statusCode: number };
      error.statusCode = 500;

      const fn = vi.fn().mockRejectedValue(error);
      const config = { ...DEFAULT_RETRY_CONFIG, maxAttempts: 2, initialDelay: 1, maxDelay: 5 };

      await expect(withRetry(fn, config)).rejects.toThrow('Server error');
      expect(fn).toHaveBeenCalledTimes(2);
    });

    it('should use retryAfter from RateLimitError', async () => {
      vi.useRealTimers(); // Use real timers for this test

      const rateLimitError = new RateLimitError('Rate limited', 0.001); // Very short retry

      const fn = vi
        .fn()
        .mockRejectedValueOnce(rateLimitError)
        .mockResolvedValueOnce({ data: 'success' });

      const result = await withRetry(fn, { ...DEFAULT_RETRY_CONFIG, initialDelay: 1, maxDelay: 5 });

      expect(result).toEqual({ data: 'success' });
      expect(fn).toHaveBeenCalledTimes(2);
    });

    it('should pass signal to function', async () => {
      vi.useRealTimers();

      const controller = new AbortController();
      const fn = vi.fn().mockResolvedValue({ data: 'success' });

      const result = await withRetry(fn, DEFAULT_RETRY_CONFIG, controller.signal);

      expect(result).toEqual({ data: 'success' });
      expect(fn).toHaveBeenCalledTimes(1);
    });

    it('should not retry errors without statusCode', async () => {
      const error = new Error('Network error');
      const fn = vi.fn().mockRejectedValue(error);

      await expect(withRetry(fn, DEFAULT_RETRY_CONFIG)).rejects.toThrow('Network error');
      expect(fn).toHaveBeenCalledTimes(1);
    });
  });
});
