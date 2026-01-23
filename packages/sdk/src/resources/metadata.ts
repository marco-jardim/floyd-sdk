/**
 * Metadata resource - NFT metadata retrieval (public endpoint)
 */

import type { RequestOptions } from '@tormentalabs/floyd-types';
import type { HttpClient } from '../http-client.js';

/** NFT Metadata response */
export interface NFTMetadata {
  name: string;
  description: string;
  image: string;
  external_url?: string;
  attributes: Array<{
    trait_type: string;
    value: string | number;
    display_type?: string;
  }>;
}

/**
 * Metadata resource client
 */
export class MetadataResource {
  constructor(private readonly http: HttpClient) {}

  /**
   * Get NFT metadata for an asset
   * This is a public endpoint used by marketplaces and wallets
   */
  async get(id: string, options?: RequestOptions): Promise<NFTMetadata> {
    return this.http.get<NFTMetadata>(`/metadata/${encodeURIComponent(id)}`, options);
  }
}
