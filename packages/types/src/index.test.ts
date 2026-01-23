import { describe, it, expect } from 'vitest';
import type {
  Asset,
  Wallet,
  HistoryEvent,
  WebhookEvent,
  PaginatedResponse,
} from './index.js';

describe('Types Package', () => {
  it('should allow asset typing', () => {
    const asset: Asset = {
      id: 'asset-123',
      tokenId: null,
      name: 'Bike Model X',
      legalEntity: 'PF',
      document: '52998224725',
      chassisNumber: 'CHS-001',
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
      createdAt: '2025-01-15T10:00:00Z',
      updatedAt: '2025-01-15T10:00:00Z',
    };

    expect(asset.id).toBe('asset-123');
    expect(asset.blockchain.status).toBe('pending');
  });

  it('should allow wallet typing', () => {
    const wallet: Wallet = {
      userId: 'user-123',
      address: '0x742d35Cc6634C0532925a3b844Bc9e7595f7aaEf',
      status: 'active',
      metadata: {
        label: 'Wallet Principal',
        purpose: 'Custodia',
      },
      createdAt: '2025-01-15T10:00:00Z',
      updatedAt: '2025-01-15T10:00:00Z',
    };

    expect(wallet.status).toBe('active');
    expect(wallet.address).toMatch(/^0x[a-fA-F0-9]{40}$/);
  });

  it('should allow history event typing', () => {
    const event: HistoryEvent = {
      id: 'evt-123',
      assetId: 'asset-123',
      eventType: 'CREATED',
      timestamp: '2025-01-15T10:00:00Z',
      actor: 'system',
      changes: {
        name: { from: null, to: 'Bike Model X' },
      },
      metadata: {
        source: 'api',
      },
    };

    expect(event.eventType).toBe('CREATED');
    expect(event.changes.name.to).toBe('Bike Model X');
  });

  it('should allow webhook event typing', () => {
    const asset: Asset = {
      id: 'asset-123',
      tokenId: null,
      name: 'Bike Model X',
      legalEntity: 'PF',
      document: '52998224725',
      chassisNumber: 'CHS-001',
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
      createdAt: '2025-01-15T10:00:00Z',
      updatedAt: '2025-01-15T10:00:00Z',
    };

    const webhookEvent: WebhookEvent<'asset.created', Asset> = {
      id: 'wh-123',
      type: 'asset.created',
      data: asset,
      createdAt: '2025-01-15T10:00:00Z',
      apiVersion: '1.0',
    };

    expect(webhookEvent.type).toBe('asset.created');
    expect(webhookEvent.data.id).toBe('asset-123');
  });

  it('should allow paginated responses typing', () => {
    const response: PaginatedResponse<Asset> = {
      items: [],
      pagination: {
        limit: 10,
        returned: 0,
        nextToken: null,
        hasNext: false,
      },
    };

    expect(response.pagination.hasNext).toBe(false);
    expect(response.items).toHaveLength(0);
  });
});