/**
 * Floyd SDK Main Client
 *
 * @example
 * ```typescript
 * import { Floyd } from '@floyd/sdk';
 *
 * const floyd = new Floyd({
 *   apiKey: process.env.FLOYD_API_KEY,
 *   baseUrl: 'https://api.floyd.example.com',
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
 * ```
 */

import type { FloydClientConfig } from '@tormentalabs/floyd-types';
import { HttpClient } from './http-client.js';
import { AssetsResource } from './resources/assets.js';
import { WalletsResource } from './resources/wallets.js';
import { HistoryResource } from './resources/history.js';
import { BlockchainResource } from './resources/blockchain.js';
import { MetadataResource } from './resources/metadata.js';
import { ConfigurationError } from './errors.js';

/**
 * Floyd SDK Client
 *
 * Main entry point for interacting with the Floyd Blockchain API.
 * All API resources are available as properties on this class.
 */
export class Floyd {
  /** Assets resource - CRUD operations for vehicle/bike NFTs */
  public readonly assets: AssetsResource;

  /** Wallets resource - Custodial wallet operations */
  public readonly wallets: WalletsResource;

  /** History resource - Event history search */
  public readonly history: HistoryResource;

  /** Blockchain resource - Network status */
  public readonly blockchain: BlockchainResource;

  /** Metadata resource - NFT metadata (public endpoint) */
  public readonly metadata: MetadataResource;

  /** Internal HTTP client */
  private readonly http: HttpClient;

  /**
   * Create a new Floyd SDK client
   *
   * @param config - Client configuration
   * @throws {ConfigurationError} If required configuration is missing
   *
   * @example
   * ```typescript
   * const floyd = new Floyd({
   *   apiKey: 'your-api-key',
   *   baseUrl: 'https://api.floyd.example.com', // optional
   *   retry: { maxAttempts: 3 }, // optional
   *   timeout: { request: 30000 }, // optional
   *   debug: true, // optional
   * });
   * ```
   */
  constructor(config: FloydClientConfig) {
    if (!config.apiKey) {
      throw new ConfigurationError('API key is required. Pass it as `apiKey` in the config.');
    }

    // Create HTTP client
    this.http = new HttpClient(config);

    // Initialize resources
    this.assets = new AssetsResource(this.http);
    this.wallets = new WalletsResource(this.http);
    this.history = new HistoryResource(this.http);
    this.blockchain = new BlockchainResource(this.http);
    this.metadata = new MetadataResource(this.http);

    // Freeze to prevent mutation
    Object.freeze(this);
  }

  /**
   * Clear the internal response cache
   */
  clearCache(): void {
    this.http.clearCache();
  }
}

/**
 * Create a Floyd SDK client
 *
 * Convenience function for creating a client instance.
 *
 * @example
 * ```typescript
 * import { createClient } from '@floyd/sdk';
 *
 * const floyd = createClient({
 *   apiKey: process.env.FLOYD_API_KEY,
 * });
 * ```
 */
export function createClient(config: FloydClientConfig): Floyd {
  return new Floyd(config);
}
