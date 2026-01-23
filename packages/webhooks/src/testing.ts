/**
 * Testing utilities for Floyd Webhooks
 *
 * @example
 * ```typescript
 * import { generateTestEvent, generateSignedPayload } from '@floyd/webhooks/testing';
 *
 * // Generate a signed test event for supertest
 * const { body, headers } = generateSignedPayload(
 *   'asset.created',
 *   { id: 'test-123', name: 'Test Asset' },
 *   'test-secret'
 * );
 *
 * const response = await request(app)
 *   .post('/webhooks')
 *   .set(headers)
 *   .send(body);
 * ```
 *
 * @packageDocumentation
 */

import type {
  WebhookEventType,
  WebhookEvent,
  AssetCreatedEventData,
  WalletCreatedEventData,
} from '@tormentalabs/floyd-types';
import { computeSignature } from './signature.js';

/** Options for generating test events */
export interface GenerateEventOptions {
  /** Event ID (auto-generated if not provided) */
  id?: string;
  /** Created timestamp (defaults to now) */
  createdAt?: string;
  /** API version (default: '1.0') */
  apiVersion?: string;
}

/**
 * Generate a test webhook event
 */
export function generateTestEvent<T extends WebhookEventType>(
  type: T,
  data: Record<string, unknown>,
  options: GenerateEventOptions = {}
): WebhookEvent {
  return {
    id: options.id ?? `evt_test_${crypto.randomUUID()}`,
    type,
    data,
    createdAt: options.createdAt ?? new Date().toISOString(),
    apiVersion: options.apiVersion ?? '1.0',
  } as WebhookEvent;
}

/**
 * Generate a signed payload ready for HTTP testing
 *
 * @returns Object with body (string) and headers for the request
 */
export function generateSignedPayload<T extends WebhookEventType>(
  type: T,
  data: Record<string, unknown>,
  secret: string,
  options: GenerateEventOptions = {}
): { body: string; headers: Record<string, string> } {
  const event = generateTestEvent(type, data, options);
  const body = JSON.stringify(event);
  const timestamp = Math.floor(Date.now() / 1000);
  const signature = computeSignature(body, timestamp, secret);

  return {
    body,
    headers: {
      'Content-Type': 'application/json',
      'X-Floyd-Signature': `t=${timestamp},v1=${signature}`,
    },
  };
}

/**
 * Generate a mock asset.created event
 */
export function generateAssetCreatedEvent(
  data: Partial<AssetCreatedEventData> = {},
  options: GenerateEventOptions = {}
): WebhookEvent<'asset.created', AssetCreatedEventData> {
  const fullData: AssetCreatedEventData = {
    id: 'mock-asset-id',
    tokenId: null,
    name: 'Test Asset',
    legalEntity: 'PF',
    document: '52998224725',
    chassisNumber: 'TEST123',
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
    ...data,
  };

  return generateTestEvent('asset.created', fullData as unknown as Record<string, unknown>, options) as WebhookEvent<
    'asset.created',
    AssetCreatedEventData
  >;
}

/**
 * Generate a mock wallet.created event
 */
export function generateWalletCreatedEvent(
  data: Partial<WalletCreatedEventData> = {},
  options: GenerateEventOptions = {}
): WebhookEvent<'wallet.created', WalletCreatedEventData> {
  const fullData: WalletCreatedEventData = {
    userId: 'mock-user-id',
    address: '0x742d35Cc6634C0532925a3b844Bc9e7595f7aaEf',
    status: 'active',
    metadata: {},
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    ...data,
  };

  return generateTestEvent('wallet.created', fullData as unknown as Record<string, unknown>, options) as WebhookEvent<
    'wallet.created',
    WalletCreatedEventData
  >;
}

/**
 * Generate a mock asset.blockchain.confirmed event
 */
export function generateBlockchainConfirmedEvent(
  data: {
    assetId?: string;
    tokenId?: string;
    transactionHash?: string;
    blockNumber?: number;
    owner?: string;
  } = {},
  options: GenerateEventOptions = {}
): WebhookEvent {
  return generateTestEvent(
    'asset.blockchain.confirmed',
    {
      assetId: data.assetId ?? 'mock-asset-id',
      tokenId: data.tokenId ?? '12345',
      transactionHash: data.transactionHash ?? '0x1234567890abcdef1234567890abcdef1234567890abcdef1234567890abcdef',
      blockNumber: data.blockNumber ?? 1234567,
      owner: data.owner ?? '0x742d35Cc6634C0532925a3b844Bc9e7595f7aaEf',
    },
    options
  );
}

/**
 * Verify that a webhook handler was called with specific event data
 * Utility for test assertions
 */
export function expectEventData<T extends Record<string, unknown>>(
  receivedEvent: WebhookEvent,
  expectedType: WebhookEventType,
  expectedData: Partial<T>
): void {
  if (receivedEvent.type !== expectedType) {
    throw new Error(`Expected event type ${expectedType}, got ${receivedEvent.type}`);
  }

  for (const [key, value] of Object.entries(expectedData)) {
    const actual = (receivedEvent.data as Record<string, unknown>)[key];
    if (JSON.stringify(actual) !== JSON.stringify(value)) {
      throw new Error(
        `Expected ${key} to be ${JSON.stringify(value)}, got ${JSON.stringify(actual)}`
      );
    }
  }
}
