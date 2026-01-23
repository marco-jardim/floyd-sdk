import { describe, it, expect, vi, beforeEach } from 'vitest';
import { AssetsResource } from './assets.js';
import type { HttpClient } from '../http-client.js';
import type {
  Asset,
  CreateAssetRequest,
  TransferRequest,
  CustodialTransferRequest,
} from '@tormentalabs/floyd-types';

const createMockHttpClient = () => ({
  get: vi.fn(),
  post: vi.fn(),
  put: vi.fn(),
  patch: vi.fn(),
  delete: vi.fn(),
});

describe('AssetsResource', () => {
  let httpClient: ReturnType<typeof createMockHttpClient>;
  let assets: AssetsResource;

  beforeEach(() => {
    httpClient = createMockHttpClient();
    assets = new AssetsResource(httpClient as unknown as HttpClient);
  });

  describe('create', () => {
    it('should create an asset', async () => {
      const request: CreateAssetRequest = {
        name: 'Test Asset',
        legalEntity: 'PF',
        document: '12345678901',
        chassisNumber: 'CHASSIS123',
        serialNumber: 'SERIAL456',
        invoiceDate: '2024-01-01',
        mileage: 1000,
      };
      const mockAsset = {
        id: 'asset-123',
        name: 'Test Asset',
        owner: '0x1234567890123456789012345678901234567890',
      };

      httpClient.post.mockResolvedValue(mockAsset);

      const result = await assets.create(request);

      expect(httpClient.post).toHaveBeenCalled();
      expect(result).toEqual(mockAsset);
    });

    it('should pass options to create', async () => {
      const request: CreateAssetRequest = {
        name: 'Test',
        legalEntity: 'PF',
        document: '12345678901',
        chassisNumber: 'CHASSIS123',
        serialNumber: 'SERIAL456',
        invoiceDate: '2024-01-01',
        mileage: 0,
      };
      const options = { idempotencyKey: 'valid-key-1234567890' };

      httpClient.post.mockResolvedValue({ id: 'asset-123' });

      await assets.create(request, options);

      expect(httpClient.post).toHaveBeenCalledWith('/assets', request, options);
    });
  });

  describe('get', () => {
    it('should get an asset by id', async () => {
      const mockAsset = {
        id: 'asset-123',
        name: 'Test Asset',
        owner: '0x1234567890123456789012345678901234567890',
      };

      httpClient.get.mockResolvedValue(mockAsset);

      const result = await assets.get('asset-123');

      expect(httpClient.get).toHaveBeenCalled();
      expect(result).toEqual(mockAsset);
    });
  });

  describe('list', () => {
    it('should list assets', async () => {
      const mockResponse = {
        items: [{ id: 'asset-1' }, { id: 'asset-2' }],
        pagination: { limit: 10, returned: 2, nextToken: null, hasNext: false },
      };

      httpClient.get.mockResolvedValue(mockResponse);

      const result = await assets.list({ owner: '0x123' });

      expect(httpClient.get).toHaveBeenCalled();
      expect(result).toEqual(mockResponse);
    });

    it('should list assets without filters', async () => {
      const mockResponse = {
        items: [],
        pagination: { limit: 10, returned: 0, nextToken: null, hasNext: false },
      };

      httpClient.get.mockResolvedValue(mockResponse);

      const result = await assets.list();

      expect(httpClient.get).toHaveBeenCalled();
      expect(result).toEqual(mockResponse);
    });
  });

  describe('listAll', () => {
    it('should return async iterator', async () => {
      httpClient.get.mockResolvedValueOnce({
        items: [{ id: 'asset-1' }],
        pagination: { limit: 1, returned: 1, nextToken: null, hasNext: false },
      });

      const iterator = assets.listAll();
      expect(iterator[Symbol.asyncIterator]).toBeDefined();

      const results: Asset[] = [];
      for await (const asset of iterator) {
        results.push(asset);
      }

      expect(results).toHaveLength(1);
      expect(results[0]!.id).toBe('asset-1');
    });

    it('should iterate through multiple pages', async () => {
      httpClient.get
        .mockResolvedValueOnce({
          items: [{ id: 'asset-1' }],
          pagination: { limit: 1, returned: 1, nextToken: 'token', hasNext: true },
        })
        .mockResolvedValueOnce({
          items: [{ id: 'asset-2' }],
          pagination: { limit: 1, returned: 1, nextToken: null, hasNext: false },
        });

      const results = await assets.listAll().toArray();

      expect(results).toHaveLength(2);
      expect(results[0]!.id).toBe('asset-1');
      expect(results[1]!.id).toBe('asset-2');
    });
  });

  describe('update', () => {
    it('should update an asset', async () => {
      const updateData = { name: 'Updated Name' };
      const mockAsset = { id: 'asset-123', name: 'Updated Name' };

      httpClient.put.mockResolvedValue(mockAsset);

      const result = await assets.update('asset-123', updateData);

      expect(httpClient.put).toHaveBeenCalled();
      expect(result).toEqual(mockAsset);
    });
  });

  describe('delete', () => {
    it('should delete an asset', async () => {
      httpClient.delete.mockResolvedValue(undefined);

      await assets.delete('asset-123');

      expect(httpClient.delete).toHaveBeenCalled();
    });
  });

  describe('transfer', () => {
    it('should transfer an asset', async () => {
      const transferData: TransferRequest = {
        name: 'New Owner',
        legalEntity: 'PJ',
        document: '12345678000190',
      };
      const mockAsset = { id: 'asset-123', owner: '0x456' };

      httpClient.post.mockResolvedValue(mockAsset);

      const result = await assets.transfer('asset-123', transferData);

      expect(httpClient.post).toHaveBeenCalled();
      expect(result).toEqual(mockAsset);
    });
  });

  describe('custodialTransfer', () => {
    it('should perform custodial transfer (link-wallet)', async () => {
      const transferData: CustodialTransferRequest = {
        toUserId: 'user-456',
        idempotencyKey: 'idem-key-123',
      };
      const mockAsset = { id: 'asset-123', owner: '0x456' };

      httpClient.post.mockResolvedValue(mockAsset);

      const result = await assets.custodialTransfer('asset-123', transferData);

      expect(httpClient.post).toHaveBeenCalled();
      expect(result).toEqual(mockAsset);
    });
  });

  describe('verify', () => {
    it('should verify an asset', async () => {
      const mockAsset = { id: 'asset-123', blockchain: { status: 'confirmed' } };

      httpClient.get.mockResolvedValue(mockAsset);

      const result = await assets.verify('asset-123');

      expect(httpClient.get).toHaveBeenCalled();
      expect(result).toEqual(mockAsset);
    });
  });

  describe('getHistory', () => {
    it('should get asset history', async () => {
      const mockHistory = {
        items: [{ action: 'created', timestamp: new Date().toISOString() }],
        pagination: { limit: 10, returned: 1, nextToken: null, hasNext: false },
      };

      httpClient.get.mockResolvedValue(mockHistory);

      const result = await assets.getHistory('asset-123');

      expect(httpClient.get).toHaveBeenCalled();
      expect(result).toEqual(mockHistory);
    });
  });

  describe('attachAccessory', () => {
    it('should attach an accessory to an asset', async () => {
      const mockAsset = { id: 'asset-123', accessories: [{ name: 'GPS' }] };

      httpClient.post.mockResolvedValue(mockAsset);

      const result = await assets.attachAccessory('asset-123', 'acc-456', {
        name: 'GPS Tracker',
        serialNumber: 'GPS-123',
      });

      expect(httpClient.post).toHaveBeenCalled();
      expect(result).toEqual(mockAsset);
    });
  });

  describe('detachAccessory', () => {
    it('should detach an accessory from an asset', async () => {
      const mockAsset = { id: 'asset-123', accessories: [] };

      httpClient.post.mockResolvedValue(mockAsset);

      const result = await assets.detachAccessory('asset-123', 'acc-456');

      expect(httpClient.post).toHaveBeenCalled();
      expect(result).toEqual(mockAsset);
    });
  });

  describe('waitForConfirmation', () => {
    it('should poll until asset is confirmed', async () => {
      const pendingAsset = { id: 'asset-123', blockchain: { status: 'pending' } };
      const confirmedAsset = { id: 'asset-123', blockchain: { status: 'confirmed' } };

      httpClient.get
        .mockResolvedValueOnce(pendingAsset)
        .mockResolvedValueOnce(pendingAsset)
        .mockResolvedValueOnce(confirmedAsset);

      const result = await assets.waitForConfirmation('asset-123', {
        interval: 10,
        timeout: 1000,
      });

      expect(result).toEqual(confirmedAsset);
      expect(httpClient.get).toHaveBeenCalledTimes(3);
    });

    it('should timeout if asset not confirmed', async () => {
      const pendingAsset = { id: 'asset-123', blockchain: { status: 'pending' } };

      httpClient.get.mockResolvedValue(pendingAsset);

      await expect(
        assets.waitForConfirmation('asset-123', { interval: 10, timeout: 50 })
      ).rejects.toThrow();
    });
  });
});
