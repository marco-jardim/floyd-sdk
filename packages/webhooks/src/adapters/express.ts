/**
 * Express.js adapter for webhook handling
 */

import type { Request, Response, NextFunction, RequestHandler } from 'express';
import type { WebhookEvent } from '@tormentalabs/floyd-types';
import { WebhookHandler, type WebhookHandlerConfig } from '../handler.js';
import { WebhookError } from '../errors.js';

/** Express middleware options */
export interface ExpressMiddlewareOptions {
  /** Handler for successful webhook processing */
  onEvent?: (event: WebhookEvent, req: Request, res: Response) => void | Promise<void>;
  /** Handler for webhook errors */
  onError?: (error: Error, req: Request, res: Response) => void | Promise<void>;
  /** Signature header name (default: 'x-floyd-signature') */
  signatureHeader?: string;
}

/**
 * Create Express middleware for webhook handling
 *
 * @example
 * ```typescript
 * import express from 'express';
 * import { createExpressMiddleware } from '@floyd/webhooks';
 *
 * const app = express();
 *
 * app.post('/webhooks',
 *   express.raw({ type: 'application/json' }),
 *   createExpressMiddleware({
 *     secret: 'whsec_...',
 *     onEvent: async (event) => {
 *       console.log(`Received: ${event.type}`);
 *     },
 *   })
 * );
 * ```
 */
export function createExpressMiddleware(
  config: WebhookHandlerConfig & ExpressMiddlewareOptions
): RequestHandler {
  const handler = new WebhookHandler(config);
  const signatureHeader = config.signatureHeader ?? 'x-floyd-signature';

  return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      // Get raw body
      const payload = getRequestBody(req);
      if (!payload) {
        res.status(400).json({ error: 'Missing request body. Use express.raw() middleware.' });
        return;
      }

      // Get signature header
      const signature = req.headers[signatureHeader];
      if (!signature || typeof signature !== 'string') {
        res.status(400).json({ error: `Missing ${signatureHeader} header` });
        return;
      }

      // Construct and handle event
      const event = handler.constructEvent(payload, signature);
      await handler.handleEvent(event);

      // Call onEvent callback if provided
      if (config.onEvent) {
        await config.onEvent(event, req, res);
      }

      // Send success response if not already sent
      if (!res.headersSent) {
        res.status(200).json({ received: true });
      }
    } catch (error) {
      // Call onError callback if provided
      if (config.onError) {
        await config.onError(error as Error, req, res);
        if (res.headersSent) return;
      }

      // Handle known webhook errors
      if (error instanceof WebhookError) {
        res.status(400).json({ error: error.message, code: error.code });
        return;
      }

      // Pass unknown errors to Express error handler
      next(error);
    }
  };
}

/**
 * Create Express middleware from an existing WebhookHandler
 */
export function expressAdapter(
  handler: WebhookHandler,
  options: Omit<ExpressMiddlewareOptions, keyof WebhookHandlerConfig> = {}
): RequestHandler {
  const signatureHeader = options.signatureHeader ?? 'x-floyd-signature';

  return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const payload = getRequestBody(req);
      if (!payload) {
        res.status(400).json({ error: 'Missing request body' });
        return;
      }

      const signature = req.headers[signatureHeader];
      if (!signature || typeof signature !== 'string') {
        res.status(400).json({ error: `Missing ${signatureHeader} header` });
        return;
      }

      const event = await handler.handleRequest(payload, signature);

      if (options.onEvent) {
        await options.onEvent(event, req, res);
      }

      if (!res.headersSent) {
        res.status(200).json({ received: true });
      }
    } catch (error) {
      if (options.onError) {
        await options.onError(error as Error, req, res);
        if (res.headersSent) return;
      }

      if (error instanceof WebhookError) {
        res.status(400).json({ error: error.message, code: error.code });
        return;
      }

      next(error);
    }
  };
}

/**
 * Get raw body from Express request
 */
function getRequestBody(req: Request): Buffer | string | undefined {
  // express.raw() stores body as Buffer
  if (Buffer.isBuffer(req.body)) {
    return req.body;
  }

  // express.text() stores body as string
  if (typeof req.body === 'string') {
    return req.body;
  }

  // Fallback: try to stringify if it's an object (not recommended)
  if (typeof req.body === 'object' && req.body !== null) {
    return JSON.stringify(req.body);
  }

  return undefined;
}
