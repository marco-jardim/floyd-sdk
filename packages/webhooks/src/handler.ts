/**
 * Webhook event handler with type-safe event routing
 */

import type { WebhookEventType, WebhookEventMap, WebhookEvent } from '@floyd/types';
import { verifySignature, parseSignatureHeader, type VerifyOptions } from './signature.js';
import { PayloadParseError, SignatureVerificationError } from './errors.js';

/** Event handler function */
export type EventHandler<T extends WebhookEventType> = (
  event: WebhookEventMap[T]
) => void | Promise<void>;

/** Catch-all handler for any event */
export type AnyEventHandler = (event: WebhookEvent) => void | Promise<void>;

/** Error handler function */
export type ErrorHandler = (error: Error, event?: WebhookEvent) => void | Promise<void>;

/** Webhook handler configuration */
export interface WebhookHandlerConfig {
  /** Webhook signing secret */
  secret: string;
  /** Timestamp tolerance in seconds (default: 300) */
  tolerance?: number;
}

/**
 * Type-safe webhook event handler
 *
 * @example
 * ```typescript
 * const handler = new WebhookHandler({ secret: 'whsec_...' });
 *
 * handler.on('asset.created', async (event) => {
 *   console.log(`New asset: ${event.data.name}`);
 * });
 *
 * handler.on('asset.blockchain.confirmed', async (event) => {
 *   console.log(`Confirmed: ${event.data.transactionHash}`);
 * });
 *
 * // Use with Express
 * app.post('/webhooks', express.raw({ type: 'application/json' }), handler.express());
 * ```
 */
export class WebhookHandler {
  private readonly secret: string;
  private readonly verifyOptions: VerifyOptions;
  private readonly handlers: Map<WebhookEventType, EventHandler<WebhookEventType>[]> = new Map();
  private readonly anyHandlers: AnyEventHandler[] = [];
  private errorHandler?: ErrorHandler;

  constructor(config: WebhookHandlerConfig) {
    this.secret = config.secret;
    this.verifyOptions = { tolerance: config.tolerance ?? 300 };
  }

  /**
   * Register a handler for a specific event type
   */
  on<T extends WebhookEventType>(eventType: T, handler: EventHandler<T>): this {
    const handlers = this.handlers.get(eventType) ?? [];
    handlers.push(handler as EventHandler<WebhookEventType>);
    this.handlers.set(eventType, handlers);
    return this;
  }

  /**
   * Register a handler for all events
   */
  onAny(handler: AnyEventHandler): this {
    this.anyHandlers.push(handler);
    return this;
  }

  /**
   * Register an error handler
   */
  onError(handler: ErrorHandler): this {
    this.errorHandler = handler;
    return this;
  }

  /**
   * Verify and parse a webhook payload
   */
  constructEvent(
    payload: string | Buffer,
    signatureHeader: string
  ): WebhookEvent {
    // Parse signature header
    const { timestamp, signature } = parseSignatureHeader(signatureHeader);

    // Verify signature
    verifySignature(
      { payload, signature, timestamp },
      this.secret,
      this.verifyOptions
    );

    // Parse payload
    try {
      const payloadStr = typeof payload === 'string' ? payload : payload.toString('utf8');
      return JSON.parse(payloadStr) as WebhookEvent;
    } catch (err) {
      throw new PayloadParseError('Invalid JSON payload', { cause: err });
    }
  }

  /**
   * Process an event by calling registered handlers
   */
  async handleEvent(event: WebhookEvent): Promise<void> {
    const eventType = event.type as WebhookEventType;

    try {
      // Call type-specific handlers
      const handlers = this.handlers.get(eventType) ?? [];
      for (const handler of handlers) {
        await handler(event as WebhookEventMap[typeof eventType]);
      }

      // Call catch-all handlers
      for (const handler of this.anyHandlers) {
        await handler(event);
      }
    } catch (error) {
      if (this.errorHandler) {
        await this.errorHandler(error as Error, event);
      } else {
        throw error;
      }
    }
  }

  /**
   * Process a raw webhook request
   */
  async handleRequest(
    payload: string | Buffer,
    signatureHeader: string
  ): Promise<WebhookEvent> {
    const event = this.constructEvent(payload, signatureHeader);
    await this.handleEvent(event);
    return event;
  }
}
