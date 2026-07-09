/**
 * useApiQuery — a thin wrapper around TanStack Query's `useQuery`
 * that:
 *   - falls back to the SQLite cache when the network is offline
 *   - re-validates when the device comes back online
 *   - exposes the same `data / isLoading / error / refetch` shape
 *
 * Use this instead of `useQuery` directly for every read that should
 * survive an offline session. For writes, see `useApiMutation`.
 */
import { useQuery, type UseQueryOptions, type QueryKey } from '@tanstack/react-query';
import { apiGet } from '@/lib/api-client';
import { useNetworkStatus } from './useNetworkStatus';
import { selectAll } from '@/lib/db';

export interface OfflineFallback<T> {
  /** Table name in the SQLite cache to read from. */
  table: string;
  /** Map a SQLite row to the API shape. */
  map: (row: Record<string, unknown>) => T;
}

export interface UseApiQueryOptions<T> extends Omit<UseQueryOptions<T, Error, T, QueryKey>, 'queryFn'> {
  path: string;
  fallback?: OfflineFallback<T>;
}

export function useApiQuery<T>({
  path,
  fallback,
  ...options
}: UseApiQueryOptions<T>) {
  const { isOnline } = useNetworkStatus();
  return useQuery<T, Error, T, QueryKey>({
    ...options,
    networkMode: 'offlineFirst',
    queryFn: async ({ signal }) => {
      if (isOnline) {
        try {
          return await apiGet<T>(path, { signal });
        } catch (err) {
          if (fallback) {
            const rows = await selectAll<Record<string, unknown>>(
              `SELECT * FROM ${fallback.table} ORDER BY cached_at DESC LIMIT 100;`,
            );
            return rows.map(fallback.map) as T;
          }
          throw err;
        }
      }
      if (fallback) {
        const rows = await selectAll<Record<string, unknown>>(
          `SELECT * FROM ${fallback.table} ORDER BY cached_at DESC LIMIT 100;`,
        );
        return rows.map(fallback.map) as T;
      }
      // No fallback configured and we're offline — let the query fail
      // so the UI can render the empty / error state.
      throw new Error('offline');
    },
  });
}
