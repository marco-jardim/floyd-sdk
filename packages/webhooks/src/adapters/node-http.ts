/**
 * Raw Node.js HTTP adapter for webhook handling
 */

import type { IncomingMessage, ServerResponse } from 'node:http';
import type { WebhookEvent } from '@tormentalabs/floyd-types';
import { WebhookHandler, type WebhookHandlerConfig } from '../handler.js';
import { WebhookError } from '../errors.js';

/** Node HTTP handler options */
export interface NodeHttpHandlerOptions {
  /** Handler for successful webhook processing */
  onEvent?: (event: WebhookEvent, req: IncomingMessage, res: ServerResponse) => void | Promise<void>;
  /** Handler for webhook errors */
  onError?: (error: Error, req: IncomingMessage, res: ServerResponse) => void | Promise<void>;
  /** Signature header name (default: 'x-floyd-signature') */
  signatureHeader?: string;
}

/** Node HTTP request handler type */
export type NodeHttpHandler = (req: IncomingMessage, res: ServerResponse) => Promise<void>;

/**
 * Create a raw Node.js HTTP handler for webhooks
 *
 * @example
 * ```typescript
 * import { createServer } from 'node:http';
 * import { createNodeHttpHandler } from '@floyd/webhooks';
 *
 * const handler = createNodeHttpHandler({
 *   secret: 'whsec_...',
 *   onEvent: async (event) => {
 *     console.log(`Received: ${event.type}`);
 *   },
 * });
 *
 * const server = createServer(handler);
 * server.listen(3000);
 * ```
 */
export function createNodeHttpHandler(
  config: WebhookHandlerConfig & NodeHttpHandlerOptions
): NodeHttpHandler {
  const handler = new WebhookHandler(config);
  const signatureHeader = (config.signatureHeader ?? 'x-floyd-signature').toLowerCase();

  return async (req: IncomingMessage, res: ServerResponse): Promise<void> => {
    try {
      // Only accept POST requests
      if (req.method !== 'POST') {
        sendResponse(res, 405, { error: 'Method not allowed' });
        return;
      }

      // Get signature header
      const signature = req.headers[signatureHeader];
      if (!signature || typeof signature !== 'string') {
        sendResponse(res, 400, { error: `Missing ${signatureHeader} header` });
        return;
      }

      // Read request body
      const payload = await readRequestBody(req);
      if (!payload) {
        sendResponse(res, 400, { error: 'Missing request body' });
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
        sendResponse(res, 200, { received: true });
      }
    } catch (error) {
      // Call onError callback if provided
      if (config.onError) {
        await config.onError(error as Error, req, res);
        if (res.headersSent) return;
      }

      // Handle known webhook errors
      if (error instanceof WebhookError) {
        sendResponse(res, 400, { error: error.message, code: error.code });
        return;
      }

      // Handle unknown errors
      console.error('Webhook handler error:', error);
      sendResponse(res, 500, { error: 'Internal server error' });
    }
  };
}

/**
 * Read the request body as a Buffer
 */
async function readRequestBody(req: IncomingMessage): Promise<Buffer | undefined> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];

    req.on('data', (chunk: Buffer) => {
      chunks.push(chunk);
    });

    req.on('end', () => {
      if (chunks.length === 0) {
        resolve(undefined);
      } else {
        resolve(Buffer.concat(chunks));
      }
    });

    req.on('error', reject);
  });
}

/**
 * Send a JSON response
 */
function sendResponse(res: ServerResponse, statusCode: number, body: object): void {
  const json = JSON.stringify(body);
  res.writeHead(statusCode, {
    'Content-Type': 'application/json',
    'Content-Length': Buffer.byteLength(json),
  });
  res.end(json);
}
