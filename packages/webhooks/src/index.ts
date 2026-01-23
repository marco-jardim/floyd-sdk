/**
 * @floyd/webhooks - Webhook handling SDK for the Floyd Blockchain API
 *
 * @example
 * ```typescript
 * import { WebhookHandler } from '@floyd/webhooks';
 * import express from 'express';
 *
 * const app = express();
 * const webhooks = new WebhookHandler({ secret: 'whsec_...' });
 *
 * webhooks.on('asset.created', async (event) => {
 *   console.log(`New asset: ${event.data.name}`);
 * });
 *
 * webhooks.on('asset.blockchain.confirmed', async (event) => {
 *   console.log(`Confirmed: ${event.data.transactionHash}`);
 * });
 *
 * app.post('/webhooks',
 *   express.raw({ type: 'application/json' }),
 *   webhooks.express()
 * );
 * ```
 *
 * @packageDocumentation
 */

// Main handler
export { WebhookHandler, type WebhookHandlerConfig, type EventHandler, type AnyEventHandler, type ErrorHandler } from './handler.js';

// Signature utilities
export {
  verifySignature,
  computeSignature,
  parseSignatureHeader,
  type VerifyParams,
  type VerifyOptions,
} from './signature.js';

// Errors
export {
  WebhookError,
  SignatureVerificationError,
  PayloadParseError,
  TimestampError,
} from './errors.js';

// Framework adapters
export {
  createExpressMiddleware,
  expressAdapter,
  type ExpressMiddlewareOptions,
} from './adapters/express.js';

export {
  createNodeHttpHandler,
  type NodeHttpHandlerOptions,
  type NodeHttpHandler,
} from './adapters/node-http.js';

// Re-export webhook event types
export type {
  WebhookEventType,
  WebhookEvent,
  WebhookEventMap,
  AssetCreatedEventData,
  AssetUpdatedEventData,
  AssetTransferredEventData,
  AssetBlockchainConfirmedEventData,
  AssetBlockchainFailedEventData,
  WalletCreatedEventData,
} from '@tormentalabs/floyd-types';
