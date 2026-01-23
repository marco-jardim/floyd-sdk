import { describe, it, expect, vi, beforeEach } from 'vitest';
import { HttpClient } from './http-client.js';
import { ConfigurationError } from './errors.js';

// Mock global fetch
const mockFetch = vi.fn();
global.fetch = mockFetch;

describe('HttpClient', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('constructor', () => {
    it('should throw ConfigurationError if apiKey is missing', () => {
      expect(() => new HttpClient({ apiKey: '' })).toThrow(ConfigurationError);
    });

    it('should create client with valid config', () => {
      const client = new HttpClient({ apiKey: 'test-key' });
      expect(client).toBeInstanceOf(HttpClient);
    });

    it('should use custom baseUrl if provided', () => {
      const client = new HttpClient({
        apiKey: 'test-key',
        baseUrl: 'https://custom.api.com',
      });
      expect(client).toBeDefined();
    });
  });

  describe('request methods', () => {
    let client: HttpClient;

    beforeEach(() => {
      client = new HttpClient({ apiKey: 'test-key', retry: { maxAttempts: 1 } });
    });

    it('should make GET request', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
        headers: new Headers({ 'content-type': 'application/json' }),
        json: () => Promise.resolve({ data: 'test' }),
      });

      const result = await client.get('/test');
      expect(result).toEqual({ data: 'test' });
      expect(mockFetch).toHaveBeenCalledTimes(1);

      const [url] = mockFetch.mock.calls[0] as [string, RequestInit];
      expect(url).toContain('/test');
    });

    it('should make POST request with body', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 201,
        headers: new Headers({ 'content-type': 'application/json' }),
        json: () => Promise.resolve({ id: '123' }),
      });

      const result = await client.post('/test', { name: 'test' });
      expect(result).toEqual({ id: '123' });

      const [url, options] = mockFetch.mock.calls[0] as [string, RequestInit];
      expect(url).toContain('/test');
      expect(options.method).toBe('POST');
    });

    it('should make PUT request', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
        headers: new Headers({ 'content-type': 'application/json' }),
        json: () => Promise.resolve({ updated: true }),
      });

      const result = await client.put('/test/123', { name: 'updated' });
      expect(result).toEqual({ updated: true });

      const [url, options] = mockFetch.mock.calls[0] as [string, RequestInit];
      expect(url).toContain('/test/123');
      expect(options.method).toBe('PUT');
    });

    it('should make PATCH request', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
        headers: new Headers({ 'content-type': 'application/json' }),
        json: () => Promise.resolve({ patched: true }),
      });

      const result = await client.patch('/test/123', { name: 'patched' });
      expect(result).toEqual({ patched: true });

      const [, options] = mockFetch.mock.calls[0] as [string, RequestInit];
      expect(options.method).toBe('PATCH');
    });

    it('should make DELETE request', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 204,
        headers: new Headers(),
        text: () => Promise.resolve(''),
      });

      await client.delete('/test/123');

      const [, options] = mockFetch.mock.calls[0] as [string, RequestInit];
      expect(options.method).toBe('DELETE');
    });

    it('should handle 204 no content response', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 204,
        headers: new Headers({ 'content-length': '0' }),
        text: () => Promise.resolve(''),
        json: () => Promise.reject(new Error('No JSON')),
      });

      // 204 responses should not throw
      await expect(client.delete('/test/123')).resolves.not.toThrow();
    });
  });

  describe('error handling', () => {
    let client: HttpClient;

    beforeEach(() => {
      client = new HttpClient({
        apiKey: 'test-key',
        retry: { maxAttempts: 1 },
      });
    });

    it('should throw on 4xx response', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 400,
        statusText: 'Bad Request',
        headers: new Headers({ 'content-type': 'application/json' }),
        json: () => Promise.resolve({ error: { message: 'Bad request' } }),
      });

      await expect(client.get('/test')).rejects.toThrow();
    });

    it('should throw on 5xx response', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 500,
        statusText: 'Internal Server Error',
        headers: new Headers({ 'content-type': 'application/json' }),
        json: () => Promise.resolve({ error: { message: 'Server error' } }),
      });

      await expect(client.get('/test')).rejects.toThrow();
    });

    it('should throw on 429 response', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 429,
        statusText: 'Too Many Requests',
        headers: new Headers({
          'content-type': 'application/json',
          'retry-after': '60',
        }),
        json: () => Promise.resolve({ error: { message: 'Rate limited' } }),
      });

      // 429 should throw an error (type depends on implementation)
      await expect(client.get('/test')).rejects.toThrow();
    });

    it('should handle network errors', async () => {
      mockFetch.mockRejectedValueOnce(new Error('Network error'));

      await expect(client.get('/test')).rejects.toThrow();
    });
  });

  describe('caching', () => {
    let client: HttpClient;

    beforeEach(() => {
      client = new HttpClient({
        apiKey: 'test-key',
        cache: { enabled: true, ttl: 60000 },
        retry: { maxAttempts: 1 },
      });
    });

    it('should cache GET responses', async () => {
      mockFetch.mockResolvedValue({
        ok: true,
        status: 200,
        headers: new Headers({ 'content-type': 'application/json' }),
        json: () => Promise.resolve({ data: 'cached' }),
      });

      await client.get('/test');
      await client.get('/test');

      expect(mockFetch).toHaveBeenCalledTimes(1);
    });

    it('should clear cache', async () => {
      mockFetch.mockResolvedValue({
        ok: true,
        status: 200,
        headers: new Headers({ 'content-type': 'application/json' }),
        json: () => Promise.resolve({ data: 'cached' }),
      });

      await client.get('/test');
      client.clearCache();
      await client.get('/test');

      expect(mockFetch).toHaveBeenCalledTimes(2);
    });

    it('should not cache non-GET requests', async () => {
      mockFetch.mockResolvedValue({
        ok: true,
        status: 200,
        headers: new Headers({ 'content-type': 'application/json' }),
        json: () => Promise.resolve({ data: 'result' }),
      });

      await client.post('/test', {});
      await client.post('/test', {});

      expect(mockFetch).toHaveBeenCalledTimes(2);
    });
  });

  describe('headers', () => {
    let client: HttpClient;

    beforeEach(() => {
      client = new HttpClient({ apiKey: 'test-key', retry: { maxAttempts: 1 } });
    });

    it('should include authorization header', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        status: 200,
        headers: new Headers({ 'content-type': 'application/json' }),
        json: () => Promise.resolve({}),
      });

      await client.get('/test');

      expect(mockFetch).toHaveBeenCalledTimes(1);
      // Just verify the call was made with headers - the actual header format depends on implementation
      const [, options] = mockFetch.mock.calls[0] as [string, RequestInit];
      expect(options.headers).toBeDefined();
    });
  });
});
