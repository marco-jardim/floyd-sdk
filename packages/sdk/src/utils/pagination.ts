/**
 * Pagination utilities for iterating over paginated API responses
 */

import type { PaginatedResponse, PaginationOptions } from '@tormentalabs/floyd-types';

/** Options for paginated iteration */
export interface PaginationIteratorOptions extends PaginationOptions {
  /** Maximum total items to fetch (default: unlimited) */
  maxItems?: number;
  /** Callback for progress updates */
  onProgress?: (progress: { fetched: number; hasMore: boolean }) => void;
}

/**
 * Create an async iterator for paginated API responses
 */
export function createPaginationIterator<T>(
  fetchPage: (options: PaginationOptions) => Promise<PaginatedResponse<T>>,
  options: PaginationIteratorOptions = {}
): AsyncIterable<T> & { toArray: () => Promise<T[]> } {
  const { limit = 100, maxItems, onProgress } = options;
  let fetchedCount = 0;

  const iterator: AsyncIterable<T> = {
    [Symbol.asyncIterator](): AsyncIterator<T> {
      let nextToken: string | undefined = options.nextToken;
      let buffer: T[] = [];
      let done = false;

      return {
        async next(): Promise<IteratorResult<T>> {
          // Return from buffer if available
          if (buffer.length > 0) {
            const value = buffer.shift()!;
            fetchedCount++;

            // Check max items limit
            if (maxItems !== undefined && fetchedCount >= maxItems) {
              done = true;
              buffer = [];
            }

            return { value, done: false };
          }

          // Check if we're done
          if (done) {
            return { value: undefined, done: true };
          }

          // Fetch next page
          const response = await fetchPage({ limit, nextToken });

          // Update buffer and pagination state
          buffer = response.items;
          nextToken = response.pagination.nextToken ?? undefined;

          // Check if there are more pages
          if (!response.pagination.hasNext) {
            done = true;
          }

          // Report progress
          onProgress?.({
            fetched: fetchedCount + buffer.length,
            hasMore: !done,
          });

          // Return first item from buffer
          if (buffer.length > 0) {
            const value = buffer.shift()!;
            fetchedCount++;

            // Check max items limit
            if (maxItems !== undefined && fetchedCount >= maxItems) {
              done = true;
              buffer = [];
            }

            return { value, done: false };
          }

          // No more items
          return { value: undefined, done: true };
        },
      };
    },
  };

  // Add toArray helper
  const iteratorWithHelpers = iterator as AsyncIterable<T> & { toArray: () => Promise<T[]> };

  iteratorWithHelpers.toArray = async function toArray(): Promise<T[]> {
    const results: T[] = [];
    for await (const item of iterator) {
      results.push(item);
    }
    return results;
  };

  return iteratorWithHelpers;
}

/**
 * Collect all items from a paginated iterator into an array
 */
export async function collectAll<T>(iterator: AsyncIterable<T>): Promise<T[]> {
  const results: T[] = [];
  for await (const item of iterator) {
    results.push(item);
  }
  return results;
}
