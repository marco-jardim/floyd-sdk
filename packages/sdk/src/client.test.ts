import { describe, it, expect, vi } from 'vitest';
import { Floyd, createClient } from './client.js';
import { ConfigurationError } from './errors.js';
import {
  createMockClient,
  createMockAsset,
  createMockWallet,
  createMockPaginatedResponse,
  createMockBlockchainStatus,
} from './testing.js';

describe('Floyd Client', () => {
  it('creates client with valid config', () => {
    const client = new Floyd({ apiKey: 'test-key' });

    expect(client.assets).toBeDefined();
    expect(client.wallets).toBeDefined();
    expect(client.history).toBeDefined();
    expect(client.blockchain).toBeDefined();
    expect(client.metadata).toBeDefined();
  });

  it('throws ConfigurationError when missing API key', () => {
    expect(() => new Floyd({})).toThrow(ConfigurationError);
    expect(() => new Floyd({ apiKey: '' })).toThrow(ConfigurationError);
  });

  it('creates client via createClient helper', () => {
    const client = createClient({ apiKey: 'test-key' });
    expect(client).toBeInstanceOf(Floyd);
  });

  it('exposes clearCache method', () => {
    const client = new Floyd({ apiKey: 'test-key' });
    expect(() => client.clearCache()).not.toThrow();
  });
});

describe('SDK Testing Utilities', () => {
  it('creates mock client with overrides', async () => {
    const mockAsset = createMockAsset({ name: 'Test Bike' });
    const client = createMockClient({
      assets: {
        get: vi.fn().mockResolvedValue(mockAsset),
      },
    });

    const asset = await client.assets.get('asset-id');
    expect(asset.name).toBe('Test Bike');
  });

  it('throws for non-implemented methods', () => {
    const client = createMockClient({});
    expect(() => client.assets.get('asset-id')).toThrow('not implemented');
  });

  it('creates mock assets with defaults', () => {
    const asset = createMockAsset();
    expect(asset.legalEntity).toBe('PF');
    expect(asset.blockchain.status).toBe('pending');
  });

  it('creates mock wallets with defaults', () => {
    const wallet = createMockWallet();
    expect(wallet.status).toBe('active');
    expect(wallet.address).toMatch(/^0x[a-fA-F0-9]{40}$/);
  });

  it('creates mock paginated response', () => {
    const response = createMockPaginatedResponse([
      createMockAsset({ name: 'Asset 1' }),
      createMockAsset({ name: 'Asset 2' }),
    ]);

    expect(response.items).toHaveLength(2);
    expect(response.pagination.hasNext).toBe(false);
  });

  it('creates mock blockchain status', () => {
    const status = createMockBlockchainStatus();
    expect(status.connected).toBe(true);
    expect(status.chainId).toBe(11155111);
  });
});