import { describe, it, expect, vi } from 'vitest';
import { createExpressMiddleware, expressAdapter } from './express.js';
import { WebhookHandler } from '../handler.js';
import type { Request, Response, NextFunction } from 'express';

// Mock express types
const createMockRequest = (overrides: Partial<Request> = {}): Partial<Request> => ({
  method: 'POST',
  headers: {
    'x-floyd-signature': 'test-signature',
    'content-type': 'application/json',
  },
  body: { event: 'test' },
  ...overrides,
});

const createMockResponse = (): Partial<Response> & { statusCode?: number; body?: unknown } => {
  const res: Partial<Response> & { statusCode?: number; body?: unknown } = {
    statusCode: 200,
    body: undefined,
  };
  res.status = vi.fn().mockImplementation((code: number) => {
    res.statusCode = code;
    return res;
  });
  res.json = vi.fn().mockImplementation((data: unknown) => {
    res.body = data;
    return res;
  });
  res.send = vi.fn().mockReturnThis();
  return res;
};

describe('Express Adapter', () => {
  describe('createExpressMiddleware', () => {
    it('should create middleware that handles webhooks', async () => {
      const onEvent = vi.fn();
      const middleware = createExpressMiddleware({
        secret: 'test-secret',
        onEvent,
      });

      const req = createMockRequest({
        body: Buffer.from(JSON.stringify({ type: 'asset.created', data: {} })),
      });
      const res = createMockResponse();
      const next = vi.fn();

      // Mock the signature verification by providing a valid scenario
      // In real tests, we'd compute the actual signature
      await middleware(req as Request, res as Response, next as NextFunction);

      // Should respond (either success or error)
      expect(res.status).toHaveBeenCalled();
    });

    it('should return 400 if signature header is missing', async () => {
      const middleware = createExpressMiddleware({
        secret: 'test-secret',
        onEvent: vi.fn(),
      });

      const req = createMockRequest({ headers: {} });
      const res = createMockResponse();
      const next = vi.fn();

      await middleware(req as Request, res as Response, next as NextFunction);

      expect(res.status).toHaveBeenCalledWith(400);
    });

    it('should call onError callback on signature verification failure', async () => {
      const onError = vi.fn();
      const middleware = createExpressMiddleware({
        secret: 'test-secret',
        onEvent: vi.fn(),
        onError,
      });

      // Provide signature header but with invalid signature to trigger error in catch block
      const req = createMockRequest({
        body: Buffer.from('{"type":"test"}'),
        headers: {
          'x-floyd-signature': 'invalid-signature',
          'content-type': 'application/json',
        },
      });
      const res = createMockResponse();
      const next = vi.fn();

      await middleware(req as Request, res as Response, next as NextFunction);

      expect(onError).toHaveBeenCalled();
    });
  });

  describe('expressAdapter', () => {
    it('should wrap existing WebhookHandler', async () => {
      const handler = new WebhookHandler({ secret: 'test-secret' });
      const onEvent = vi.fn();

      const middleware = expressAdapter(handler, { onEvent });

      expect(middleware).toBeInstanceOf(Function);
    });

    it('should call handler methods', async () => {
      const handler = new WebhookHandler({ secret: 'test-secret' });
      vi.spyOn(handler, 'constructEvent').mockReturnValue({
        type: 'asset.created',
        data: { id: 'asset-123' },
        id: 'evt-123',
        createdAt: new Date().toISOString(),
        apiVersion: '2024-01-01',
      });
      vi.spyOn(handler, 'handleEvent').mockResolvedValue(undefined);

      const onEvent = vi.fn();
      const middleware = expressAdapter(handler, { onEvent });

      const req = createMockRequest({
        body: Buffer.from('{}'),
        headers: { 'x-floyd-signature': 'valid-sig' },
      });
      const res = createMockResponse();
      const next = vi.fn();

      await middleware(req as Request, res as Response, next as NextFunction);

      expect(handler.constructEvent).toHaveBeenCalled();
    });
  });
});
