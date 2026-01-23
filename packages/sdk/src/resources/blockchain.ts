/**
 * Blockchain resource - Network status and utilities
 */

import type { BlockchainStatusResponse, RequestOptions } from '@tormentalabs/floyd-types';
import type { HttpClient } from '../http-client.js';

/**
 * Blockchain resource client
 */
export class BlockchainResource {
  constructor(private readonly http: HttpClient) {}

  /**
   * Get blockchain connection status
   */
  async status(options?: RequestOptions): Promise<BlockchainStatusResponse> {
    return this.http.get<BlockchainStatusResponse>('/blockchain/status', options);
  }

  /**
   * Check if the blockchain service is connected
   */
  async isConnected(options?: RequestOptions): Promise<boolean> {
    try {
      const status = await this.status(options);
      return status.connected;
    } catch {
      return false;
    }
  }
}
