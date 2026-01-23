/**
 * Testing utilities for Floyd SDK
 *
 * @example
 * ```typescript
 * import { createMockClient } from '@floyd/sdk/testing';
 *
 * const mockFloyd = createMockClient({
 *   assets: {
 *     create: async (data) => ({ id: 'mock-id', ...data }),
 *   },
 * });
 *
 * // Use in tests
 * const asset = await mockFloyd.assets.create({ ... });
 * ```
 *
 * @packageDocumentation
 */

import type {
  Asset,
  Wallet,
  HistoryEvent,
  BlockchainStatusResponse,
  PaginatedResponse,
} from '@floyd/types';

import type { Floyd } from './client.js';
import type { NFTMetadata } from './resources/metadata.js';

/** Mock implementation for a resource method */
type MockMethod<T extends (...args: unknown[]) => unknown> = T | jest.Mock<ReturnType<T>, Parameters<T>>;

/** Partial mock implementations for resources */
export interface MockResourceOverrides {
  assets?: Partial<{
    create: MockMethod<Floyd['assets']['create']>;
    get: MockMethod<Floyd['assets']['get']>;
    list: MockMethod<Floyd['assets']['list']>;
    update: MockMethod<Floyd['assets']['update']>;
    delete: MockMethod<Floyd['assets']['delete']>;
    transfer: MockMethod<Floyd['assets']['transfer']>;
    verify: MockMethod<Floyd['assets']['verify']>;
    getHistory: MockMethod<Floyd['assets']['getHistory']>;
  }>;
  wallets?: Partial<{
    create: MockMethod<Floyd['wallets']['create']>;
    get: MockMethod<Floyd['wallets']['get']>;
    getBalance: MockMethod<Floyd['wallets']['getBalance']>;
    signMessage: MockMethod<Floyd['wallets']['signMessage']>;
    signTypedData: MockMethod<Floyd['wallets']['signTypedData']>;
  }>;
  history?: Partial<{
    search: MockMethod<Floyd['history']['search']>;
  }>;
  blockchain?: Partial<{
    status: MockMethod<Floyd['blockchain']['status']>;
  }>;
  metadata?: Partial<{
    get: MockMethod<Floyd['metadata']['get']>;
  }>;
}

/**
 * Create a mock Floyd client for testing
 *
 * All methods throw "Not implemented" by default unless overridden.
 */
export function createMockClient(overrides: MockResourceOverrides = {}): Floyd {
  const notImplemented = () => {
    throw new Error('Mock method not implemented');
  };

  const mockAssets = {
    create: overrides.assets?.create ?? notImplemented,
    get: overrides.assets?.get ?? notImplemented,
    list: overrides.assets?.list ?? notImplemented,
    listAll: notImplemented,
    update: overrides.assets?.update ?? notImplemented,
    delete: overrides.assets?.delete ?? notImplemented,
    transfer: overrides.assets?.transfer ?? notImplemented,
    custodialTransfer: notImplemented,
    verify: overrides.assets?.verify ?? notImplemented,
    getHistory: overrides.assets?.getHistory ?? notImplemented,
    attachAccessory: notImplemented,
    detachAccessory: notImplemented,
    waitForConfirmation: notImplemented,
  };

  const mockWallets = {
    create: overrides.wallets?.create ?? notImplemented,
    get: overrides.wallets?.get ?? notImplemented,
    getBalance: overrides.wallets?.getBalance ?? notImplemented,
    signMessage: overrides.wallets?.signMessage ?? notImplemented,
    signTypedData: overrides.wallets?.signTypedData ?? notImplemented,
    signTransaction: notImplemented,
    health: notImplemented,
  };

  const mockHistory = {
    search: overrides.history?.search ?? notImplemented,
    searchAll: notImplemented,
  };

  const mockBlockchain = {
    status: overrides.blockchain?.status ?? notImplemented,
    isConnected: notImplemented,
  };

  const mockMetadata = {
    get: overrides.metadata?.get ?? notImplemented,
  };

  return {
    assets: mockAssets,
    wallets: mockWallets,
    history: mockHistory,
    blockchain: mockBlockchain,
    metadata: mockMetadata,
    clearCache: () => {},
  } as unknown as Floyd;
}

/**
 * Generate a mock asset for testing
 */
export function createMockAsset(overrides: Partial<Asset> = {}): Asset {
  return {
    id: 'mock-asset-id',
    tokenId: null,
    name: 'Mock Asset',
    legalEntity: 'PF',
    document: '52998224725',
    chassisNumber: 'MOCK123',
    serialNumber: 'SN-001',
    invoiceDate: '2025-01-15',
    mileage: 0,
    owner: null,
    uri: null,
    notes: null,
    accessories: [],
    blockchain: {
      status: 'pending',
      attempts: 0,
      lastError: null,
      transactionHash: null,
      tokenId: null,
      confirmedAt: null,
    },
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    ...overrides,
  };
}

/**
 * Generate a mock wallet for testing
 */
export function createMockWallet(overrides: Partial<Wallet> = {}): Wallet {
  return {
    userId: 'mock-user-id',
    address: '0x742d35Cc6634C0532925a3b844Bc9e7595f7aaEf',
    status: 'active',
    metadata: {},
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    ...overrides,
  };
}

/**
 * Generate a mock history event for testing
 */
export function createMockHistoryEvent(overrides: Partial<HistoryEvent> = {}): HistoryEvent {
  return {
    id: 'mock-event-id',
    assetId: 'mock-asset-id',
    eventType: 'CREATED',
    timestamp: new Date().toISOString(),
    actor: 'system',
    changes: {},
    metadata: {},
    ...overrides,
  };
}

/**
 * Generate a mock paginated response for testing
 */
export function createMockPaginatedResponse<T>(
  items: T[],
  hasNext: boolean = false
): PaginatedResponse<T> {
  return {
    items,
    pagination: {
      limit: items.length,
      returned: items.length,
      nextToken: hasNext ? 'mock-next-token' : null,
      hasNext,
    },
  };
}

/**
 * Generate a mock blockchain status for testing
 */
export function createMockBlockchainStatus(
  overrides: Partial<BlockchainStatusResponse> = {}
): BlockchainStatusResponse {
  return {
    connected: true,
    network: 'sepolia',
    chainId: 11155111,
    latestBlock: 1234567,
    contractAddress: '0x1234567890123456789012345678901234567890',
    contractVersion: '1.0.0',
    ...overrides,
  };
}

/**
 * Generate mock NFT metadata for testing
 */
export function createMockNFTMetadata(overrides: Partial<NFTMetadata> = {}): NFTMetadata {
  return {
    name: 'Mock NFT',
    description: 'A mock NFT for testing',
    image: 'https://example.com/image.png',
    attributes: [
      { trait_type: 'Type', value: 'Bike' },
      { trait_type: 'Mileage', value: 0, display_type: 'number' },
    ],
    ...overrides,
  };
}
