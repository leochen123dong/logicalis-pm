/**
 * useNetworkStatus — returns the current connectivity state and the
 * transport (wifi / cellular / etc). Backed by `useNetworkStore` so
 * the result is consistent across the entire app and re-renders are
 * driven by Zustand.
 */
import { useNetworkStore } from '@/stores/network-store';

export function useNetworkStatus() {
  const isOnline = useNetworkStore((s) => s.isOnline);
  const type = useNetworkStore((s) => s.type);
  return { isOnline, type };
}
