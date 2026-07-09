'use client';

/**
 * TanStack Query bindings for the customer portal.
 *
 * Wraps `apiRequest` / `apiList` so every component pulls its session
 * token from Clerk automatically. Returns the same shape as `useQuery`
 * so existing patterns translate 1:1.
 */

import {
  useQuery,
  useMutation,
  useQueryClient,
  type QueryKey,
  type UseQueryOptions,
  type UseMutationOptions,
} from '@tanstack/react-query';
import { useAuth } from './useAuth';
import { apiRequest, apiList, ApiError } from '@/lib/api-client';
import type { Paginated } from '@logicalis/shared-types';

type QueryParams = Record<string, string | number | boolean | undefined | null>;

export function useApiQuery<TData>(
  key: QueryKey,
  path: string,
  params?: QueryParams,
  options?: Omit<UseQueryOptions<TData, ApiError>, 'queryKey' | 'queryFn'>,
) {
  const { getToken, isSignedIn } = useAuth();

  return useQuery<TData, ApiError>({
    queryKey: [...key, params ?? {}],
    queryFn: async () => {
      const token = await getToken();
      return apiRequest<TData>(path, { query: params, token });
    },
    enabled: (options?.enabled ?? true) && isSignedIn,
    ...options,
  });
}

export function useApiList<TItem>(
  key: QueryKey,
  path: string,
  params?: QueryParams,
  options?: Omit<UseQueryOptions<Paginated<TItem>, ApiError>, 'queryKey' | 'queryFn'>,
) {
  const { getToken, isSignedIn } = useAuth();

  return useQuery<Paginated<TItem>, ApiError>({
    queryKey: [...key, params ?? {}],
    queryFn: async () => {
      const token = await getToken();
      return apiList<TItem>(path, params, { token });
    },
    enabled: (options?.enabled ?? true) && isSignedIn,
    ...options,
  });
}

export function useApiMutation<TInput, TOutput>(
  path: string | ((input: TInput) => string),
  method: 'POST' | 'PUT' | 'PATCH' | 'DELETE' = 'POST',
  options?: UseMutationOptions<TOutput, ApiError, TInput>,
) {
  const { getToken } = useAuth();
  const qc = useQueryClient();

  return useMutation<TOutput, ApiError, TInput>({
    mutationFn: async (input: TInput) => {
      const token = await getToken();
      const url = typeof path === 'function' ? path(input) : path;
      return apiRequest<TOutput>(url, {
        method,
        body: method === 'DELETE' ? undefined : (input as unknown),
        token,
      });
    },
    ...options,
    onSuccess: (data, vars, ctx, mutation) => {
      options?.onSuccess?.(data, vars, ctx, mutation);
      // Invalidate everything by default; specific keys can be invalidated
      // by the caller via `onSuccess` override.
      qc.invalidateQueries();
    },
  });
}