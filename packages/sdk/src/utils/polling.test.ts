import { describe, it, expect } from 'vitest';
import { waitForConfirmation, waitFor } from './polling.js';

describe('Polling Utilities', () => {
  it('waits for confirmation when already confirmed', async () => {
    const asset = {
      id: 'asset-123',
      blockchain: { status: 'confirmed' },
    };

    const result = await waitForConfirmation(async () => asset);
    expect(result.blockchain.status).toBe('confirmed');
  });

  it('waits for confirmation after retry', async () => {
    let calls = 0;
    const asset = {
      id: 'asset-123',
      blockchain: { status: 'confirmed' },
    };

    const result = await waitForConfirmation(async () => {
      calls += 1;
      if (calls < 2) {
        return { ...asset, blockchain: { status: 'pending' } };
      }
      return asset;
    }, { interval: 1, timeout: 100 });

    expect(result.blockchain.status).toBe('confirmed');
    expect(calls).toBeGreaterThan(1);
  });

  it('waits for generic condition', async () => {
    let value = 0;
    const result = await waitFor(async () => {
      value += 1;
      return value >= 2 ? value : null;
    }, { interval: 1, timeout: 100 });

    expect(result).toBe(2);
  });
});