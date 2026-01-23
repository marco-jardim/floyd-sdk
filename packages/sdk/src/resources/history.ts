/**
 * History resource - Event history search and retrieval
 */

import type {
  HistoryEvent,
  HistorySearchFilters,
  PaginatedResponse,
  PaginationOptions,
  RequestOptions,
} from '@tormentalabs/floyd-types';

import type { HttpClient } from '../http-client.js';
import { createPaginationIterator, type PaginationIteratorOptions } from '../utils/pagination.js';

/** Extended filters for history search */
export interface HistoryListFilters extends HistorySearchFilters, PaginationOptions {}

/**
 * History resource client
 */
export class HistoryResource {
  constructor(private readonly http: HttpClient) {}

  /**
   * Search history events with filters
   */
  async search(
    filters: HistoryListFilters = {},
    options?: RequestOptions
  ): Promise<PaginatedResponse<HistoryEvent>> {
    const params = new URLSearchParams();

    if (filters.limit !== undefined) params.set('limit', String(filters.limit));
    if (filters.nextToken !== undefined) params.set('nextToken', filters.nextToken);
    if (filters.assetId !== undefined) params.set('assetId', filters.assetId);
    if (filters.eventType !== undefined) params.set('eventType', filters.eventType);
    if (filters.fromDate !== undefined) params.set('fromDate', filters.fromDate);
    if (filters.toDate !== undefined) params.set('toDate', filters.toDate);
    if (filters.actor !== undefined) params.set('actor', filters.actor);

    const query = params.toString();
    const path = query ? `/history?${query}` : '/history';

    return this.http.get<PaginatedResponse<HistoryEvent>>(path, options);
  }

  /**
   * Search all history events with auto-pagination
   */
  searchAll(
    filters: Omit<HistoryListFilters, 'nextToken'> & PaginationIteratorOptions = {}
  ): AsyncIterable<HistoryEvent> & { toArray: () => Promise<HistoryEvent[]> } {
    const { maxItems, onProgress, ...searchFilters } = filters;

    return createPaginationIterator(
      (paginationOpts) => this.search({ ...searchFilters, ...paginationOpts }),
      { maxItems, onProgress, limit: filters.limit }
    );
  }
}
