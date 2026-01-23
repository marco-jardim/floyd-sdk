import { describe, it, expect, vi, beforeEach } from 'vitest';
import { WalletsResource } from './wallets.js';
import type { HttpClient } from '../http-client.js';

const createMockHttpClient = () => ({
  get: vi.fn(),
  post: vi.fn(),
  put: vi.fn(),
  patch: vi.fn(),
  delete: vi.fn(),
});

describe('WalletsResource', () => {
  let httpClient: ReturnType<typeof createMockHttpClient>;
  let wallets: WalletsResource;

  beforeEach(() => {
    httpClient = createMockHttpClient();
    wallets = new WalletsResource(httpClient as unknown as HttpClient);
  });

  describe('create', () => {
    it('should create a wallet for a user', async () => {
      const mockWallet = {
        userId: 'user-123',
        address: '0x1234567890123456789012345678901234567890',
      };

      httpClient.post.mockResolvedValue(mockWallet);

      const result = await wallets.create({ userId: 'user-123' });

      expect(httpClient.post).toHaveBeenCalledWith('/wallets', { userId: 'user-123' }, undefined);
      expect(result).toEqual(mockWallet);
    });

    it('should pass options to create', async () => {
      const options = { idempotencyKey: 'key-123' };

      httpClient.post.mockResolvedValue({});

      await wallets.create({ userId: 'user-123' }, options);

      expect(httpClient.post).toHaveBeenCalledWith('/wallets', { userId: 'user-123' }, options);
    });
  });

  describe('get', () => {
    it('should get a wallet by user id', async () => {
      const mockWallet = {
        userId: 'user-123',
        address: '0x1234567890123456789012345678901234567890',
      };

      httpClient.get.mockResolvedValue(mockWallet);

      const result = await wallets.get('user-123');

      expect(httpClient.get).toHaveBeenCalledWith('/wallets/user-123', undefined);
      expect(result).toEqual(mockWallet);
    });
  });

  describe('getBalance', () => {
    it('should get wallet balance', async () => {
      const mockBalance = {
        balance: '1000000000000000000',
        formattedBalance: '1.0',
        symbol: 'ETH',
      };

      httpClient.get.mockResolvedValue(mockBalance);

      const result = await wallets.getBalance('user-123');

      expect(httpClient.get).toHaveBeenCalledWith('/wallets/user-123/balance', undefined);
      expect(result).toEqual(mockBalance);
    });
  });

  describe('signMessage', () => {
    it('should sign a message', async () => {
      const mockSignature = {
        signature: '0xsignature123',
        message: 'Hello World',
      };

      httpClient.post.mockResolvedValue(mockSignature);

      const result = await wallets.signMessage('user-123', { message: 'Hello World' });

      expect(httpClient.post).toHaveBeenCalledWith(
        '/wallets/user-123/sign-message',
        { message: 'Hello World' },
        undefined
      );
      expect(result).toEqual(mockSignature);
    });
  });

  describe('signTypedData', () => {
    it('should sign typed data', async () => {
      const typedData = {
        domain: { name: 'Test' },
        types: { Test: [{ name: 'value', type: 'uint256' }] },
        value: { value: 123 },
      };
      const mockSignature = { signature: '0xsignature456' };

      httpClient.post.mockResolvedValue(mockSignature);

      const result = await wallets.signTypedData('user-123', typedData);

      expect(httpClient.post).toHaveBeenCalledWith(
        '/wallets/user-123/sign-typed-data',
        typedData,
        undefined
      );
      expect(result).toEqual(mockSignature);
    });
  });

  describe('signTransaction', () => {
    it('should sign a transaction', async () => {
      const txData = {
        to: '0xrecipient',
        value: '1000000000000000000',
        data: '0x',
      };
      const mockResult = { signedTransaction: '0xsignedtx' };

      httpClient.post.mockResolvedValue(mockResult);

      const result = await wallets.signTransaction('user-123', txData);

      expect(httpClient.post).toHaveBeenCalledWith(
        '/wallets/user-123/sign-transaction',
        txData,
        undefined
      );
      expect(result).toEqual(mockResult);
    });
  });

  describe('health', () => {
    it('should check wallet service health', async () => {
      const mockHealth = { status: 'healthy', timestamp: new Date().toISOString() };

      httpClient.get.mockResolvedValue(mockHealth);

      const result = await wallets.health();

      expect(httpClient.get).toHaveBeenCalledWith('/wallets/health', undefined);
      expect(result).toEqual(mockHealth);
    });
  });
});
