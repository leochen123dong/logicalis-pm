/**
 * Mounted once at the top of the app. Its only job is to wire up
 * NetInfo → network-store and trigger the offline queue drainer
 * when the device comes back online. Renders nothing.
 */
import { useEffect } from 'react';
import NetInfo from '@react-native-community/netinfo';
import { useNetworkStore } from '@/stores/network-store';
import { useOfflineQueueActions } from '@/hooks/useOfflineQueue';

export function NetworkBootstrap() {
  const setOnline = useNetworkStore((s) => s.setOnline);
  const setType = useNetworkStore((s) => s.setType);
  const drain = useOfflineQueueActions().drain;

  useEffect(() => {
    // Fetch initial state synchronously (NetInfo caches the last known
    // connection so this resolves almost immediately).
    NetInfo.fetch().then((state) => {
      setOnline(!!state.isConnected && state.isInternetReachable !== false);
      setType((state.type ?? 'unknown') as 'wifi' | 'cellular' | 'ethernet' | 'vpn' | 'none' | 'unknown');
    });

    const unsub = NetInfo.addEventListener((state) => {
      const online = !!state.isConnected && state.isInternetReachable !== false;
      const wasOnline = useNetworkStore.getState().isOnline;
      setOnline(online);
      setType((state.type ?? 'unknown') as 'wifi' | 'cellular' | 'ethernet' | 'vpn' | 'none' | 'unknown');
      // When we just came back online, drain the offline queue.
      if (!wasOnline && online) {
        void drain();
      }
    });
    return () => unsub();
  }, [setOnline, setType, drain]);

  return null;
}
