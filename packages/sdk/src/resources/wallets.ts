/**
 * Wallets resource - Custodial wallet operations
 */

import type {
  Wallet,
  CreateWalletRequest,
  WalletBalance,
  SignMessageRequest,
  SignTypedDataRequest,
  SignatureResponse,
  RequestOptions,
} from '@tormentalabs/floyd-types';

import type { HttpClient } from '../http-client.js';

/**
 * Wallets resource client
 */
export class WalletsResource {
  constructor(private readonly http: HttpClient) {}

  /**
   * Create a new custodial wallet for a user
   */
  async create(data: CreateWalletRequest, options?: RequestOptions): Promise<Wallet> {
    return this.http.post<Wallet>('/wallets', data, options);
  }

  /**
   * Get wallet information for a user
   */
  async get(userId: string, options?: RequestOptions): Promise<Wallet> {
    return this.http.get<Wallet>(`/wallets/${encodeURIComponent(userId)}`, options);
  }

  /**
   * Get wallet ETH balance
   */
  async getBalance(userId: string, options?: RequestOptions): Promise<WalletBalance> {
    return this.http.get<WalletBalance>(
      `/wallets/${encodeURIComponent(userId)}/balance`,
      options
    );
  }

  /**
   * Sign a message using EIP-191 (personal_sign)
   */
  async signMessage(
    userId: string,
    data: SignMessageRequest,
    options?: RequestOptions
  ): Promise<SignatureResponse> {
    return this.http.post<SignatureResponse>(
      `/wallets/${encodeURIComponent(userId)}/sign-message`,
      data,
      options
    );
  }

  /**
   * Sign typed data using EIP-712
   */
  async signTypedData(
    userId: string,
    data: SignTypedDataRequest,
    options?: RequestOptions
  ): Promise<SignatureResponse> {
    return this.http.post<SignatureResponse>(
      `/wallets/${encodeURIComponent(userId)}/sign-typed-data`,
      data,
      options
    );
  }

  /**
   * Sign a raw transaction
   * Note: This returns the signed transaction, it does NOT broadcast it
   */
  async signTransaction(
    userId: string,
    data: {
      to: string;
      value?: string;
      data?: string;
      gasLimit?: string;
      maxFeePerGas?: string;
      maxPriorityFeePerGas?: string;
      nonce?: number;
    },
    options?: RequestOptions
  ): Promise<{ signedTransaction: string; hash: string }> {
    return this.http.post<{ signedTransaction: string; hash: string }>(
      `/wallets/${encodeURIComponent(userId)}/sign-transaction`,
      data,
      options
    );
  }

  /**
   * Check wallet service health
   */
  async health(options?: RequestOptions): Promise<{ status: string; message: string }> {
    return this.http.get<{ status: string; message: string }>('/wallets/health', options);
  }
}
