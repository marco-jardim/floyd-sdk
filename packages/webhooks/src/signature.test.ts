import { describe, it, expect } from 'vitest';
import {
  computeSignature,
  parseSignatureHeader,
  verifySignature,
} from './signature.js';
import { SignatureVerificationError, TimestampError } from './errors.js';

const TEST_SECRET = 'whsec_test_secret_12345';

describe('Webhook Signature Utils', () => {
  it('computes HMAC signature', () => {
    const signature = computeSignature('{"type":"test"}', 1234567890, TEST_SECRET);

    expect(signature).toHaveLength(64);
    expect(signature).toMatch(/^[a-f0-9]+$/i);
  });

  it('parses signature header', () => {
    const header = 't=1234567890,v1=abc123def456';
    const parsed = parseSignatureHeader(header);

    expect(parsed.timestamp).toBe(1234567890);
    expect(parsed.signature).toBe('abc123def456');
  });

  it('throws on missing timestamp', () => {
    expect(() => parseSignatureHeader('v1=abc123')).toThrow(SignatureVerificationError);
  });

  it('throws on missing signature', () => {
    expect(() => parseSignatureHeader('t=1234567890')).toThrow(SignatureVerificationError);
  });

  it('verifies valid signature', () => {
    const payload = '{"type":"test"}';
    const timestamp = Math.floor(Date.now() / 1000);
    const signature = computeSignature(payload, timestamp, TEST_SECRET);

    expect(() => verifySignature({ payload, signature, timestamp }, TEST_SECRET)).not.toThrow();
  });

  it('throws on invalid signature', () => {
    const payload = '{"type":"test"}';
    const timestamp = Math.floor(Date.now() / 1000);

    expect(() => verifySignature({ payload, signature: 'invalid', timestamp }, TEST_SECRET))
      .toThrow(SignatureVerificationError);
  });

  it('throws on expired timestamp', () => {
    const payload = '{"type":"test"}';
    const oldTimestamp = Math.floor(Date.now() / 1000) - 600;
    const signature = computeSignature(payload, oldTimestamp, TEST_SECRET);

    expect(() => verifySignature(
      { payload, signature, timestamp: oldTimestamp },
      TEST_SECRET,
      { tolerance: 300 }
    )).toThrow(TimestampError);
  });
});