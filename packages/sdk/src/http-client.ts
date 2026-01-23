/**
 * HTTP client with retry, caching, and request/response handling
 */

import type {
  FloydClientConfig,
  RequestOptions,
  RetryConfig,
  TimeoutConfig,
  CacheConfig,
  RequestHooks,
  APIErrorResponse,
} from '@tormentalabs/floyd-types';

import {
  FloydError,
  NetworkError,
  TimeoutError,
  AbortError,
  RateLimitError,
  createErrorFromResponse,
} from './errors.js';
import { withRetry, DEFAULT_RETRY_CONFIG } from './utils/retry.js';
import { IdempotencyManager } from './utils/idempotency.js';

/** Default configuration values */
const DEFAULTS = {
  baseUrl: 'https://api.floyd.example.com',
  timeout: { request: 30000, connect: 5000 } satisfies Required<TimeoutConfig>,
  cache: { enabled: false, ttl: 60000, maxSize: 100, methods: ['GET'] } satisfies Required<CacheConfig>,
};

/** Cache entry */
interface CacheEntry {
  data: unknown;
  timestamp: number;
}

/** HTTP request method */
type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

/**
 * HTTP client for Floyd API
 */
export class HttpClient {
  private readonly apiKey: string;
  private readonly baseUrl: string;
  private readonly retryConfig: Required<RetryConfig>;
  private readonly timeoutConfig: Required<TimeoutConfig>;
  private readonly cacheConfig: Required<CacheConfig>;
  private readonly hooks: RequestHooks;
  private readonly debug: boolean;
  private readonly logger: Pick<Console, 'log' | 'warn' | 'error' | 'debug'>;
  private readonly idempotency: IdempotencyManager;
  private readonly cache: Map<string, CacheEntry> = new Map();

  constructor(config: FloydClientConfig) {
    if (!config.apiKey) {
      throw new FloydError('API key is required', 'CONFIGURATION_ERROR');
    }

    this.apiKey = config.apiKey;
    this.baseUrl = (config.baseUrl ?? DEFAULTS.baseUrl).replace(/\/$/, '');
    this.retryConfig = { ...DEFAULT_RETRY_CONFIG, ...config.retry };
    this.timeoutConfig = { ...DEFAULTS.timeout, ...config.timeout };
    this.cacheConfig = { ...DEFAULTS.cache, ...config.cache };
    this.hooks = config.hooks ?? {};
    this.debug = config.debug ?? false;
    this.logger = config.logger ?? console;
    this.idempotency = new IdempotencyManager(config.idempotency);

    // Freeze configuration to prevent mutation
    Object.freeze(this);
  }

  /**
   * Make an HTTP request to the Floyd API
   */
  async request<T>(
    method: HttpMethod,
    path: string,
    body?: unknown,
    options: RequestOptions = {}
  ): Promise<T> {
    const url = `${this.baseUrl}${path}`;
    const cacheKey = method === 'GET' ? `${method}:${url}` : undefined;

    // Check cache for GET requests
    if (cacheKey && this.cacheConfig.enabled && !options.skipCache) {
      const cached = this.getFromCache(cacheKey);
      if (cached !== undefined) {
        this.log('debug', `Cache hit: ${cacheKey}`);
        return cached as T;
      }
    }

    // Build headers
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      'X-API-Key': this.apiKey,
      'User-Agent': '@floyd/sdk/1.0.0',
    };

    // Add idempotency key for mutating requests
    if (method !== 'GET') {
      const idempotencyKey = this.idempotency.getKey(options.idempotencyKey);
      if (idempotencyKey) {
        headers[this.idempotency.headerName] = idempotencyKey;
      }
    }

    // Build request
    let request = new Request(url, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal: options.signal,
    });

    // Run beforeRequest hooks
    for (const hook of this.hooks.beforeRequest ?? []) {
      request = await hook(request);
    }

    this.log('debug', `${method} ${path}`, body);

    // Execute with retry
    const response = await withRetry(
      () => this.executeRequest(request, options),
      this.retryConfig,
      options.signal
    );

    // Parse response
    const data = await this.parseResponse<T>(response);

    // Run afterResponse hooks
    for (const hook of this.hooks.afterResponse ?? []) {
      await hook(response);
    }

    // Cache successful GET responses
    if (cacheKey && this.cacheConfig.enabled && response.ok) {
      this.setInCache(cacheKey, data);
    }

    return data;
  }

  /**
   * Execute a single request with timeout
   */
  private async executeRequest(request: Request, options: RequestOptions): Promise<Response> {
    const timeout = options.timeout ?? this.timeoutConfig.request;

    // Create abort controller for timeout
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(new TimeoutError(timeout)), timeout);

    // Link with user-provided signal
    if (options.signal) {
      options.signal.addEventListener('abort', () => {
        controller.abort(options.signal?.reason);
      });
    }

    try {
      const response = await fetch(request.url, {
        method: request.method,
        headers: request.headers,
        body: request.body,
        signal: controller.signal,
      });

      return response;
    } catch (error) {
      // Handle abort errors
      if (error instanceof DOMException && error.name === 'AbortError') {
        if (options.signal?.aborted) {
          throw new AbortError('Request was aborted by user', { cause: error });
        }
        throw new TimeoutError(timeout, { cause: error });
      }

      // Handle network errors
      throw new NetworkError(
        error instanceof Error ? error.message : 'Network request failed',
        { cause: error }
      );
    } finally {
      clearTimeout(timeoutId);
    }
  }

  /**
   * Parse response body and handle errors
   */
  private async parseResponse<T>(response: Response): Promise<T> {
    const contentType = response.headers.get('content-type');
    const isJson = contentType?.includes('application/json');

    // Parse body
    let data: unknown;
    if (isJson) {
      try {
        data = await response.json();
      } catch {
        data = undefined;
      }
    } else {
      data = await response.text();
    }

    // Handle errors
    if (!response.ok) {
      const errorResponse = isJson ? (data as APIErrorResponse) : { error: String(data) };

      // Extract Retry-After for rate limit errors
      if (response.status === 429) {
        const retryAfter = response.headers.get('Retry-After');
        throw new RateLimitError(
          errorResponse.error ?? 'Rate limit exceeded',
          retryAfter ? parseInt(retryAfter, 10) : undefined
        );
      }

      throw createErrorFromResponse(response.status, errorResponse);
    }

    return data as T;
  }

  /**
   * Get cached response
   */
  private getFromCache(key: string): unknown | undefined {
    const entry = this.cache.get(key);
    if (!entry) return undefined;

    const age = Date.now() - entry.timestamp;
    if (age > this.cacheConfig.ttl) {
      this.cache.delete(key);
      return undefined;
    }

    return entry.data;
  }

  /**
   * Set cached response
   */
  private setInCache(key: string, data: unknown): void {
    // Evict oldest entries if at max size
    if (this.cache.size >= this.cacheConfig.maxSize) {
      const oldestKey = this.cache.keys().next().value;
      if (oldestKey) {
        this.cache.delete(oldestKey);
      }
    }

    this.cache.set(key, { data, timestamp: Date.now() });
  }

  /**
   * Clear all cached responses
   */
  clearCache(): void {
    this.cache.clear();
  }

  /**
   * Log a message if debug mode is enabled
   */
  private log(level: 'log' | 'warn' | 'error' | 'debug', message: string, data?: unknown): void {
    if (!this.debug) return;

    const prefix = `[Floyd SDK]`;
    if (data !== undefined) {
      this.logger[level](prefix, message, data);
    } else {
      this.logger[level](prefix, message);
    }
  }

  // Convenience methods

  get<T>(path: string, options?: RequestOptions): Promise<T> {
    return this.request<T>('GET', path, undefined, options);
  }

  post<T>(path: string, body?: unknown, options?: RequestOptions): Promise<T> {
    return this.request<T>('POST', path, body, options);
  }

  put<T>(path: string, body?: unknown, options?: RequestOptions): Promise<T> {
    return this.request<T>('PUT', path, body, options);
  }

  patch<T>(path: string, body?: unknown, options?: RequestOptions): Promise<T> {
    return this.request<T>('PATCH', path, body, options);
  }

  delete<T>(path: string, options?: RequestOptions): Promise<T> {
    return this.request<T>('DELETE', path, undefined, options);
  }
}
