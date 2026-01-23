/**
 * Polling utilities for async operations
 */

import type { Asset, BlockchainStatus } from '@tormentalabs/floyd-types';
import { TimeoutError } from '../errors.js';
import { sleep } from './retry.js';

/** Options for polling operations */
export interface PollingOptions {
  /** Maximum time to wait in milliseconds (default: 120000 - 2 minutes) */
  timeout?: number;
  /** Interval between polls in milliseconds (default: 3000) */
  interval?: number;
  /** Callback for status updates */
  onProgress?: (status: BlockchainStatus) => void;
  /** Abort signal for cancellation */
  signal?: AbortSignal;
}

/** Terminal blockchain statuses */
const TERMINAL_STATUSES: BlockchainStatus[] = ['confirmed', 'failed', 'skipped'];

/**
 * Wait for an asset to reach a terminal blockchain status
 */
export async function waitForConfirmation(
  fetchAsset: () => Promise<Asset>,
  options: PollingOptions = {}
): Promise<Asset> {
  const { timeout = 120000, interval = 3000, onProgress, signal } = options;

  const startTime = Date.now();

  // eslint-disable-next-line no-constant-condition
  while (true) {
    // Check for abort
    if (signal?.aborted) {
      throw signal.reason;
    }

    // Check for timeout
    const elapsed = Date.now() - startTime;
    if (elapsed >= timeout) {
      throw new TimeoutError(timeout);
    }

    // Fetch current asset state
    const asset = await fetchAsset();
    const status = asset.blockchain.status;

    // Report progress
    onProgress?.(status);

    // Check if we've reached a terminal status
    if (TERMINAL_STATUSES.includes(status)) {
      return asset;
    }

    // Wait before next poll
    const remainingTime = timeout - elapsed;
    const waitTime = Math.min(interval, remainingTime);
    await sleep(waitTime, signal);
  }
}

/**
 * Wait for a condition to become true
 */
export async function waitFor<T>(
  check: () => Promise<T | null | undefined>,
  options: PollingOptions = {}
): Promise<T> {
  const { timeout = 120000, interval = 3000, signal } = options;

  const startTime = Date.now();

  // eslint-disable-next-line no-constant-condition
  while (true) {
    // Check for abort
    if (signal?.aborted) {
      throw signal.reason;
    }

    // Check for timeout
    const elapsed = Date.now() - startTime;
    if (elapsed >= timeout) {
      throw new TimeoutError(timeout);
    }

    // Check condition
    const result = await check();
    if (result !== null && result !== undefined) {
      return result;
    }

    // Wait before next poll
    const remainingTime = timeout - elapsed;
    const waitTime = Math.min(interval, remainingTime);
    await sleep(waitTime, signal);
  }
}
