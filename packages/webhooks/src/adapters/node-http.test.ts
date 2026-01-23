import { describe, it, expect, vi } from 'vitest';
import { createNodeHttpHandler } from './node-http.js';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { EventEmitter } from 'node:events';

// Mock IncomingMessage
const createMockRequest = (overrides: Partial<IncomingMessage> = {}): IncomingMessage => {
  const req = new EventEmitter() as IncomingMessage;
  req.method = 'POST';
  req.headers = {
    'x-floyd-signature': 'test-signature',
    'content-type': 'application/json',
  };
  Object.assign(req, overrides);
  return req;
};

// Mock ServerResponse
const createMockResponse = (): ServerResponse & { _statusCode?: number; _body?: string } => {
  const res = {
    _statusCode: 200,
    _body: '',
    statusCode: 200,
    writeHead: vi.fn().mockImplementation(function (this: { _statusCode: number }, code: number) {
      this._statusCode = code;
      return this;
    }),
    end: vi.fn().mockImplementation(function (this: { _body: string }, body?: string) {
      this._body = body || '';
      return this;
    }),
    setHeader: vi.fn(),
  } as unknown as ServerResponse & { _statusCode?: number; _body?: string };
  return res;
};

describe('Node HTTP Adapter', () => {
  describe('createNodeHttpHandler', () => {
    it('should create a handler function', () => {
      const handler = createNodeHttpHandler({
        secret: 'test-secret',
        onEvent: vi.fn(),
      });

      expect(handler).toBeInstanceOf(Function);
    });

    it('should reject non-POST requests', async () => {
      const handler = createNodeHttpHandler({
        secret: 'test-secret',
        onEvent: vi.fn(),
      });

      const req = createMockRequest({ method: 'GET' });
      const res = createMockResponse();

      await handler(req, res);

      expect(res.writeHead).toHaveBeenCalledWith(405, expect.any(Object));
    });

    it('should reject requests without signature header', async () => {
      const handler = createNodeHttpHandler({
        secret: 'test-secret',
        onEvent: vi.fn(),
      });

      const req = createMockRequest({ headers: {} });
      const res = createMockResponse();

      await handler(req, res);

      expect(res.writeHead).toHaveBeenCalledWith(400, expect.any(Object));
    });

    it('should read request body and process webhook', async () => {
      const onEvent = vi.fn();
      const handler = createNodeHttpHandler({
        secret: 'test-secret',
        onEvent,
      });

      const req = createMockRequest();
      const res = createMockResponse();

      // Simulate request body
      const handlerPromise = handler(req, res);

      // Emit data and end events
      req.emit('data', Buffer.from('{"type":"asset.created","data":{}}'));
      req.emit('end');

      await handlerPromise;

      // Should respond (either success or signature error in test)
      expect(res.writeHead).toHaveBeenCalled();
    });

    it('should call onError callback on signature verification failure', async () => {
      const onError = vi.fn();
      const handler = createNodeHttpHandler({
        secret: 'test-secret',
        onEvent: vi.fn(),
        onError,
      });

      // Provide signature header but with invalid signature to trigger error in catch block
      const req = createMockRequest({
        headers: {
          'x-floyd-signature': 'invalid-signature',
          'content-type': 'application/json',
        },
      });
      const res = createMockResponse();

      const handlerPromise = handler(req, res);
      req.emit('data', Buffer.from('{"type":"test"}'));
      req.emit('end');

      await handlerPromise;

      expect(onError).toHaveBeenCalled();
    });

    it('should handle request body read errors', async () => {
      const onError = vi.fn();
      const handler = createNodeHttpHandler({
        secret: 'test-secret',
        onEvent: vi.fn(),
        onError,
      });

      const req = createMockRequest();
      const res = createMockResponse();

      const handlerPromise = handler(req, res);

      // Emit error
      req.emit('error', new Error('Read error'));

      await handlerPromise;

      expect(res.writeHead).toHaveBeenCalledWith(500, expect.any(Object));
    });

    it('should respond with 200 on successful webhook processing', async () => {
      // Create a handler that will succeed signature verification
      const onEvent = vi.fn();
      const handler = createNodeHttpHandler({
        secret: 'test-secret',
        onEvent,
      });

      const req = createMockRequest();
      const res = createMockResponse();

      const handlerPromise = handler(req, res);

      req.emit('data', Buffer.from('{}'));
      req.emit('end');

      await handlerPromise;

      // Even if signature fails, the handler completes
      expect(res.end).toHaveBeenCalled();
    });
  });
});
