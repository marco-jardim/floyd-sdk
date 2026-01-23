/**
 * Webhook signature verification using HMAC-SHA256
 */

import { createHmac, timingSafeEqual } from 'node:crypto';
import { SignatureVerificationError, TimestampError } from './errors.js';

/** Parameters for signature verification */
export interface VerifyParams {
  /** Raw request body as string or Buffer */
  payload: string | Buffer;
  /** Signature from X-Floyd-Signature header */
  signature: string;
  /** Timestamp from X-Floyd-Timestamp header */
  timestamp: string | number;
}

/** Options for signature verification */
export interface VerifyOptions {
  /** Timestamp tolerance in seconds (default: 300 = 5 minutes) */
  tolerance?: number;
}

/**
 * Compute HMAC-SHA256 signature for a payload
 */
export function computeSignature(
  payload: string | Buffer,
  timestamp: number,
  secret: string
): string {
  const signedPayload = `${timestamp}.${typeof payload === 'string' ? payload : payload.toString('utf8')}`;
  return createHmac('sha256', secret).update(signedPayload).digest('hex');
}

/**
 * Verify webhook signature
 *
 * @throws {SignatureVerificationError} If signature is invalid
 * @throws {TimestampError} If timestamp is outside tolerance
 */
export function verifySignature(
  params: VerifyParams,
  secret: string,
  options: VerifyOptions = {}
): boolean {
  const { payload, signature, timestamp } = params;
  const { tolerance = 300 } = options;

  // Parse timestamp
  const timestampNum = typeof timestamp === 'string' ? parseInt(timestamp, 10) : timestamp;
  if (isNaN(timestampNum)) {
    throw new SignatureVerificationError('Invalid timestamp format');
  }

  // Check timestamp tolerance
  const now = Math.floor(Date.now() / 1000);
  const age = Math.abs(now - timestampNum);
  if (age > tolerance) {
    throw new TimestampError(timestampNum, tolerance);
  }

  // Compute expected signature
  const expectedSignature = computeSignature(payload, timestampNum, secret);

  // Timing-safe comparison
  const sigBuffer = Buffer.from(signature, 'hex');
  const expectedBuffer = Buffer.from(expectedSignature, 'hex');

  if (sigBuffer.length !== expectedBuffer.length) {
    throw new SignatureVerificationError('Signature length mismatch');
  }

  if (!timingSafeEqual(sigBuffer, expectedBuffer)) {
    throw new SignatureVerificationError('Signature mismatch');
  }

  return true;
}

/**
 * Parse the X-Floyd-Signature header
 * Format: "t=timestamp,v1=signature"
 */
export function parseSignatureHeader(header: string): { timestamp: number; signature: string } {
  const parts = header.split(',');
  let timestamp: number | undefined;
  let signature: string | undefined;

  for (const part of parts) {
    const [key, value] = part.split('=');
    if (key === 't') {
      timestamp = parseInt(value ?? '', 10);
    } else if (key === 'v1') {
      signature = value;
    }
  }

  if (timestamp === undefined || isNaN(timestamp)) {
    throw new SignatureVerificationError('Missing or invalid timestamp in signature header');
  }

  if (!signature) {
    throw new SignatureVerificationError('Missing signature in header');
  }

  return { timestamp, signature };
}
