import { describe, it, expect } from 'vitest';
import { createPaginationIterator } from './pagination.js';

describe('Pagination Utilities', () => {
  it('iterates through all items', async () => {
    const pages = [
      { items: ['a', 'b'], pagination: { limit: 2, returned: 2, nextToken: 'next', hasNext: true } },
      { items: ['c'], pagination: { limit: 2, returned: 1, nextToken: null, hasNext: false } },
    ];
    let call = 0;

    const iterator = createPaginationIterator(async () => pages[call++]);
    const results: string[] = [];

    for await (const item of iterator) {
      results.push(item);
    }

    expect(results).toEqual(['a', 'b', 'c']);
  });

  it('collects items with toArray', async () => {
    const iterator = createPaginationIterator(async () => ({
      items: ['x', 'y'],
      pagination: { limit: 2, returned: 2, nextToken: null, hasNext: false },
    }));

    const results = await iterator.toArray();
    expect(results).toEqual(['x', 'y']);
  });

  it('calls onProgress callback', async () => {
    const progress: number[] = [];
    const iterator = createPaginationIterator(
      async () => ({
        items: ['x'],
        pagination: { limit: 1, returned: 1, nextToken: null, hasNext: false },
      }),
      {
        onProgress: ({ fetched }) => progress.push(fetched),
      }
    );

    await iterator.toArray();
    expect(progress).toEqual([1]);
  });

  it('respects maxItems', async () => {
    const iterator = createPaginationIterator(
      async () => ({
        items: ['a', 'b', 'c'],
        pagination: { limit: 3, returned: 3, nextToken: null, hasNext: false },
      }),
      { maxItems: 2 }
    );

    const results = await iterator.toArray();
    expect(results).toEqual(['a', 'b']);
  });
});