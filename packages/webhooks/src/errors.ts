/**
 * Webhook-specific error classes
 */

/**
 * Base error class for webhook errors
 */
export class WebhookError extends Error {
  public readonly code: string;

  constructor(message: string, code: string, options?: ErrorOptions) {
    super(message, options);
    this.name = 'WebhookError';
    this.code = code;

    if (Error.captureStackTrace) {
      Error.captureStackTrace(this, this.constructor);
    }
  }
}

/**
 * Error thrown when signature verification fails
 */
export class SignatureVerificationError extends WebhookError {
  constructor(message: string = 'Signature verification failed', options?: ErrorOptions) {
    super(message, 'SIGNATURE_VERIFICATION_FAILED', options);
    this.name = 'SignatureVerificationError';
  }
}

/**
 * Error thrown when webhook payload is invalid
 */
export class PayloadParseError extends WebhookError {
  constructor(message: string = 'Failed to parse webhook payload', options?: ErrorOptions) {
    super(message, 'PAYLOAD_PARSE_ERROR', options);
    this.name = 'PayloadParseError';
  }
}

/**
 * Error thrown when timestamp is too old (replay attack prevention)
 */
export class TimestampError extends WebhookError {
  public readonly timestamp: number;
  public readonly tolerance: number;

  constructor(timestamp: number, tolerance: number, options?: ErrorOptions) {
    super(
      `Timestamp ${timestamp} is outside tolerance of ${tolerance} seconds`,
      'TIMESTAMP_OUTSIDE_TOLERANCE',
      options
    );
    this.name = 'TimestampError';
    this.timestamp = timestamp;
    this.tolerance = tolerance;
  }
}
