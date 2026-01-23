import { describe, it, expect } from 'vitest';
import {
  FloydError,
  ValidationError,
  NotFoundError,
  AuthenticationError,
  AuthorizationError,
  RateLimitError,
  TimeoutError,
  NetworkError,
  ConflictError,
  BlockchainError,
  ConfigurationError,
  isFloydError,
  isRetryableError,
  getUserMessage,
} from './errors.js';

describe('SDK Error Classes', () => {
  it('creates base FloydError with hints', () => {
    const error = new FloydError('Test error', 'AUTHENTICATION_ERROR', 401);

    expect(error.code).toBe('AUTHENTICATION_ERROR');
    expect(error.statusCode).toBe(401);
    expect(error.hasHints).toBe(true);
    expect(error.message).toContain('Dicas');
    expect(error.shortMessage).toBe('Test error');
  });

  it('creates ValidationError with details', () => {
    const details = [
      { message: 'name is required', path: ['name'], type: 'any.required' },
      { message: 'document is invalid', path: ['document'], type: 'string.base' },
    ];
    const error = new ValidationError('Validation failed', details);

    expect(error.code).toBe('VALIDATION_ERROR');
    expect(error.details).toHaveLength(2);
    expect(error.fieldErrors.name).toBe('name is required');
    expect(error.fieldErrors.document).toBe('document is invalid');
    expect(error.summary).toContain('name');
    expect(error.summary).toContain('document');
  });

  it('creates NotFoundError with context', () => {
    const error = new NotFoundError('Asset not found', 'asset', 'asset-123');

    expect(error.code).toBe('NOT_FOUND');
    expect(error.resourceType).toBe('asset');
    expect(error.resourceId).toBe('asset-123');
    expect(error.shortMessage).toContain('encontrado');
  });

  it('creates AuthenticationError with translation', () => {
    const error = new AuthenticationError('Authentication failed');

    expect(error.code).toBe('AUTHENTICATION_ERROR');
    expect(error.shortMessage).toContain('API Key');
  });

  it('creates AuthorizationError with translation', () => {
    const error = new AuthorizationError('Access denied');

    expect(error.code).toBe('AUTHORIZATION_ERROR');
    expect(error.shortMessage).toContain('Acesso negado');
  });

  it('creates RateLimitError with retryAfter', () => {
    const error = new RateLimitError('Rate limit exceeded', 30);

    expect(error.code).toBe('RATE_LIMIT_EXCEEDED');
    expect(error.retryAfter).toBe(30);
    expect(error.shortMessage).toContain('30');
  });

  it('creates TimeoutError with elapsed seconds', () => {
    const error = new TimeoutError(30000);

    expect(error.code).toBe('TIMEOUT');
    expect(error.timeout).toBe(30000);
    expect(error.shortMessage).toContain('30');
  });

  it('creates NetworkError with message', () => {
    const error = new NetworkError('ECONNREFUSED');

    expect(error.code).toBe('NETWORK_ERROR');
    expect(error.shortMessage).toContain('rede');
  });

  it('creates ConflictError with status 409', () => {
    const error = new ConflictError('Wallet already exists');

    expect(error.code).toBe('CONFLICT');
    expect(error.statusCode).toBe(409);
    expect(error.shortMessage).toContain('Carteira');
  });

  it('creates BlockchainError with tx hash', () => {
    const error = new BlockchainError('Transaction failed', '0x1234567890');

    expect(error.code).toBe('BLOCKCHAIN_ERROR');
    expect(error.transactionHash).toBe('0x1234567890');
  });

  it('creates ConfigurationError with message', () => {
    const error = new ConfigurationError('API Key missing');

    expect(error.code).toBe('CONFIGURATION_ERROR');
    expect(error.shortMessage).toContain('configura');
  });
});

describe('SDK Error Utilities', () => {
  it('detects Floyd errors', () => {
    expect(isFloydError(new FloydError('Test', 'TEST'))).toBe(true);
    expect(isFloydError(new Error('Test'))).toBe(false);
    expect(isFloydError(null)).toBe(false);
  });

  it('detects retryable errors', () => {
    expect(isRetryableError(new RateLimitError('test', 10))).toBe(true);
    expect(isRetryableError(new TimeoutError(1000))).toBe(true);
    expect(isRetryableError(new NetworkError('test'))).toBe(true);
    expect(isRetryableError(new ValidationError('test', []))).toBe(false);
  });

  it('returns user-friendly message', () => {
    const error = new NotFoundError('Asset not found', 'asset', '123');
    const message = getUserMessage(error);

    expect(message).toContain('encontrado');
    expect(message).not.toContain('Dicas');
  });
});
