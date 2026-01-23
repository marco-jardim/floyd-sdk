/**
 * Assets resource - CRUD operations for vehicle/bike NFTs
 */

import type {
  Asset,
  CreateAssetRequest,
  UpdateAssetRequest,
  TransferRequest,
  CustodialTransferRequest,
  AsyncOperationResponse,
  AssetVerification,
  HistoryEvent,
  PaginatedResponse,
  PaginationOptions,
  RequestOptions,
} from '@tormentalabs/floyd-types';

import type { HttpClient } from '../http-client.js';
import { createPaginationIterator, type PaginationIteratorOptions } from '../utils/pagination.js';
import { waitForConfirmation, type PollingOptions } from '../utils/polling.js';

/** Filters for listing assets */
export interface AssetListFilters extends PaginationOptions {
  legalEntity?: 'PF' | 'PJ';
  blockchainStatus?: 'pending' | 'processing' | 'confirmed' | 'failed' | 'skipped';
  owner?: string;
  document?: string;
}

/**
 * Assets resource client
 */
export class AssetsResource {
  constructor(private readonly http: HttpClient) {}

  /**
   * Create a new asset (mint NFT)
   * This is an async operation - the asset will be created immediately
   * but blockchain minting happens in the background
   */
  async create(data: CreateAssetRequest, options?: RequestOptions): Promise<Asset> {
    return this.http.post<Asset>('/assets', data, options);
  }

  /**
   * Get a single asset by ID
   */
  async get(id: string, options?: RequestOptions): Promise<Asset> {
    return this.http.get<Asset>(`/assets/${encodeURIComponent(id)}`, options);
  }

  /**
   * List assets with optional filters
   */
  async list(
    filters: AssetListFilters = {},
    options?: RequestOptions
  ): Promise<PaginatedResponse<Asset>> {
    const params = new URLSearchParams();

    if (filters.limit !== undefined) params.set('limit', String(filters.limit));
    if (filters.nextToken !== undefined) params.set('nextToken', filters.nextToken);
    if (filters.legalEntity !== undefined) params.set('legalEntity', filters.legalEntity);
    if (filters.blockchainStatus !== undefined) params.set('blockchainStatus', filters.blockchainStatus);
    if (filters.owner !== undefined) params.set('owner', filters.owner);
    if (filters.document !== undefined) params.set('document', filters.document);

    const query = params.toString();
    const path = query ? `/assets?${query}` : '/assets';

    return this.http.get<PaginatedResponse<Asset>>(path, options);
  }

  /**
   * List all assets with auto-pagination
   * Returns an async iterator that fetches pages automatically
   *
   * @example
   * ```typescript
   * for await (const asset of floyd.assets.listAll({ batchSize: 50 })) {
   *   console.log(asset.name);
   * }
   *
   * // Or collect all into an array
   * const allAssets = await floyd.assets.listAll().toArray();
   * ```
   */
  listAll(
    filters: Omit<AssetListFilters, 'nextToken'> & PaginationIteratorOptions = {}
  ): AsyncIterable<Asset> & { toArray: () => Promise<Asset[]> } {
    const { maxItems, onProgress, ...listFilters } = filters;

    return createPaginationIterator(
      (paginationOpts) => this.list({ ...listFilters, ...paginationOpts }),
      { maxItems, onProgress, limit: filters.limit }
    );
  }

  /**
   * Update an asset
   */
  async update(
    id: string,
    data: UpdateAssetRequest,
    options?: RequestOptions
  ): Promise<Asset> {
    return this.http.put<Asset>(`/assets/${encodeURIComponent(id)}`, data, options);
  }

  /**
   * Delete an asset
   */
  async delete(id: string, options?: RequestOptions): Promise<void> {
    await this.http.delete<void>(`/assets/${encodeURIComponent(id)}`, options);
  }

  /**
   * Transfer asset ownership to a new owner
   * This is an async operation - returns immediately with transfer ID
   */
  async transfer(
    id: string,
    data: TransferRequest,
    options?: RequestOptions
  ): Promise<AsyncOperationResponse> {
    return this.http.post<AsyncOperationResponse>(
      `/assets/${encodeURIComponent(id)}/transfer`,
      data,
      options
    );
  }

  /**
   * Transfer asset to a custodial wallet by user ID
   */
  async custodialTransfer(
    id: string,
    data: CustodialTransferRequest,
    options?: RequestOptions
  ): Promise<AsyncOperationResponse> {
    return this.http.post<AsyncOperationResponse>(
      `/assets/${encodeURIComponent(id)}/link-wallet`,
      data,
      options
    );
  }

  /**
   * Verify asset on blockchain
   */
  async verify(id: string, options?: RequestOptions): Promise<AssetVerification> {
    return this.http.get<AssetVerification>(
      `/assets/${encodeURIComponent(id)}/verify`,
      options
    );
  }

  /**
   * Get asset history (events)
   */
  async getHistory(
    id: string,
    pagination?: PaginationOptions,
    options?: RequestOptions
  ): Promise<PaginatedResponse<HistoryEvent>> {
    const params = new URLSearchParams();

    if (pagination?.limit !== undefined) params.set('limit', String(pagination.limit));
    if (pagination?.nextToken !== undefined) params.set('nextToken', pagination.nextToken);

    const query = params.toString();
    const path = `/assets/${encodeURIComponent(id)}/history${query ? `?${query}` : ''}`;

    return this.http.get<PaginatedResponse<HistoryEvent>>(path, options);
  }

  /**
   * Attach an accessory/component to an asset
   */
  async attachAccessory(
    assetId: string,
    accessoryId: string,
    data: { name: string; serialNumber?: string },
    options?: RequestOptions
  ): Promise<Asset> {
    return this.http.post<Asset>(
      `/assets/${encodeURIComponent(assetId)}/accessories/${encodeURIComponent(accessoryId)}/attach`,
      data,
      options
    );
  }

  /**
   * Detach an accessory/component from an asset
   */
  async detachAccessory(
    assetId: string,
    accessoryId: string,
    options?: RequestOptions
  ): Promise<Asset> {
    return this.http.post<Asset>(
      `/assets/${encodeURIComponent(assetId)}/accessories/${encodeURIComponent(accessoryId)}/detach`,
      {},
      options
    );
  }

  /**
   * Wait for an asset to reach a terminal blockchain status
   *
   * @example
   * ```typescript
   * const asset = await floyd.assets.create({ ... });
   * const confirmed = await floyd.assets.waitForConfirmation(asset.id, {
   *   timeout: 120000,
   *   onProgress: (status) => console.log(`Status: ${status}`),
   * });
   * ```
   */
  async waitForConfirmation(id: string, options?: PollingOptions): Promise<Asset> {
    return waitForConfirmation(() => this.get(id), options);
  }
}
