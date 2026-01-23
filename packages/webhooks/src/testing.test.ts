import { describe, it, expect } from 'vitest';
import {
  generateSignedPayload,
  generateAssetCreatedEvent,
  generateWalletCreatedEvent,
  generateBlockchainConfirmedEvent,
  expectEventData,
} from './testing.js';

const TEST_SECRET = 'whsec_test_secret_12345';

describe('Webhook Testing Utilities', () => {
  it('generates signed payload', () => {
    const { body, headers } = generateSignedPayload(
      'asset.created',
      { id: 'asset-123', name: 'Test' },
      TEST_SECRET
    );

    expect(body).toContain('asset.created');
    expect(headers['Content-Type']).toBe('application/json');
    expect(headers['X-Floyd-Signature']).toContain('t=');
    expect(headers['X-Floyd-Signature']).toContain('v1=');
  });

  it('generates asset created event', () => {
    const event = generateAssetCreatedEvent({ name: 'Custom Asset' });

    expect(event.type).toBe('asset.created');
    expect(event.data.name).toBe('Custom Asset');
    expect(event.data.id).toBeDefined();
  });

  it('generates wallet created event', () => {
    const event = generateWalletCreatedEvent({ status: 'active' });

    expect(event.type).toBe('wallet.created');
    expect(event.data.status).toBe('active');
    expect(event.data.userId).toBeDefined();
  });

  it('generates blockchain confirmed event', () => {
    const event = generateBlockchainConfirmedEvent({
      assetId: 'asset-123',
      transactionHash: '0xabc',
    });

    expect(event.type).toBe('asset.blockchain.confirmed');
    expect(event.data.assetId).toBe('asset-123');
    expect(event.data.transactionHash).toBe('0xabc');
  });

  it('validates event data with expectEventData', () => {
    const event = generateAssetCreatedEvent({ name: 'Test Asset' });

    expect(() => expectEventData(event, 'asset.created', { name: 'Test Asset' }))
      .not.toThrow();
  });
});
