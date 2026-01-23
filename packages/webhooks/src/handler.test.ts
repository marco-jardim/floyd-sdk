import { describe, it, expect, vi, beforeEach } from 'vitest';
import { WebhookHandler } from './handler.js';
import { SignatureVerificationError, PayloadParseError } from './errors.js';
import { generateSignedPayload, generateAssetCreatedEvent } from './testing.js';
import { computeSignature } from './signature.js';

const TEST_SECRET = 'whsec_test_secret_12345';

describe('WebhookHandler', () => {
  let handler: WebhookHandler;

  beforeEach(() => {
    handler = new WebhookHandler({ secret: TEST_SECRET });
  });

  it('constructs event from valid payload', () => {
    const { body, headers } = generateSignedPayload(
      'asset.created',
      { id: 'asset-123', name: 'Test Asset' },
      TEST_SECRET
    );

    const event = handler.constructEvent(body, headers['X-Floyd-Signature']);
    expect(event.type).toBe('asset.created');
    expect(event.data.id).toBe('asset-123');
  });

  it('throws on invalid signature', () => {
    const body = JSON.stringify({ type: 'asset.created', data: {} });

    expect(() => handler.constructEvent(body, 't=1234567890,v1=invalid'))
      .toThrow();
  });

  it('throws on invalid JSON payload', () => {
    const timestamp = Math.floor(Date.now() / 1000);
    const payload = 'not-json';
    const signature = computeSignature(payload, timestamp, TEST_SECRET);

    expect(() => handler.constructEvent(payload, `t=${timestamp},v1=${signature}`))
      .toThrow(PayloadParseError);
  });

  it('calls handler for specific event', async () => {
    const mockHandler = vi.fn();
    handler.on('asset.created', mockHandler);

    const event = generateAssetCreatedEvent({ name: 'Test' });
    await handler.handleEvent(event);

    expect(mockHandler).toHaveBeenCalledTimes(1);
    expect(mockHandler).toHaveBeenCalledWith(event);
  });

  it('calls onAny handler', async () => {
    const anyHandler = vi.fn();
    handler.onAny(anyHandler);

    const event = generateAssetCreatedEvent({});
    await handler.handleEvent(event);

    expect(anyHandler).toHaveBeenCalledTimes(1);
  });

  it('calls error handler on failure', async () => {
    const errorHandler = vi.fn();
    handler.onError(errorHandler);

    handler.on('asset.created', () => {
      throw new Error('Handler failed');
    });

    const event = generateAssetCreatedEvent({});
    await handler.handleEvent(event);

    expect(errorHandler).toHaveBeenCalledTimes(1);
    expect(errorHandler.mock.calls[0][0].message).toBe('Handler failed');
  });

  it('handles full request flow', async () => {
    const mockHandler = vi.fn();
    handler.on('asset.created', mockHandler);

    const { body, headers } = generateSignedPayload(
      'asset.created',
      { id: 'asset-123', name: 'Test' },
      TEST_SECRET
    );

    const event = await handler.handleRequest(body, headers['X-Floyd-Signature']);
    expect(event.type).toBe('asset.created');
    expect(mockHandler).toHaveBeenCalledTimes(1);
  });
});