/**
 * @floyd/sdk - Official Node.js SDK for the Floyd Blockchain API
 *
 * @example
 * ```typescript
 * import { Floyd } from '@floyd/sdk';
 *
 * const floyd = new Floyd({
 *   apiKey: process.env.FLOYD_API_KEY,
 * });
 *
 * // Create an asset
 * const asset = await floyd.assets.create({
 *   name: 'My Bike',
 *   legalEntity: 'PF',
 *   document: '12345678901',
 *   chassisNumber: 'ABC123',
 *   serialNumber: 'SN-001',
 *   invoiceDate: '2025-01-15',
 *   mileage: 0,
 * });
 *
 * // Wait for blockchain confirmation
 * const confirmed = await floyd.assets.waitForConfirmation(asset.id);
 * console.log(`Confirmed with tx: ${confirmed.blockchain.transactionHash}`);
 * ```
 *
 * @packageDocumentation
 */

// Main client
export { Floyd, createClient } from './client.js';

// Errors
export {
  FloydError,
  APIError,
  ValidationError,
  AuthenticationError,
  AuthorizationError,
  NotFoundError,
  RateLimitError,
  TimeoutError,
  NetworkError,
  AbortError,
  ConfigurationError,
  ConflictError,
  BlockchainError,
  // Utilities
  isFloydError,
  isRetryableError,
  getUserMessage,
  type ErrorContext,
} from './errors.js';

// Resources
export { AssetsResource, type AssetListFilters } from './resources/assets.js';
export { WalletsResource } from './resources/wallets.js';
export { HistoryResource, type HistoryListFilters } from './resources/history.js';
export { BlockchainResource } from './resources/blockchain.js';
export { MetadataResource, type NFTMetadata } from './resources/metadata.js';

// Utilities
export { createPaginationIterator, collectAll } from './utils/pagination.js';
export { waitForConfirmation, waitFor, type PollingOptions } from './utils/polling.js';
export {
  generateIdempotencyKey,
  validateIdempotencyKey,
  IdempotencyManager,
} from './utils/idempotency.js';
export { withRetry, calculateDelay, sleep } from './utils/retry.js';

// Re-export validators for convenience
export { cpf, cnpj, validators, validateDocument, detectDocumentType } from '@tormentalabs/floyd-validators';

// Re-export all types
export type * from '@tormentalabs/floyd-types';

// Default export
export { Floyd as default } from './client.js';
