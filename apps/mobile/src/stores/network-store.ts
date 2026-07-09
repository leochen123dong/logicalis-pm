/**
 * Network store — single source of truth for "are we online?". The
 * `NetworkBootstrap` component (mounted in the root layout) listens
 * to NetInfo and updates this store. All other code (offline
 * indicator, offline queue, screens) reads from here.
 */
import { create } from 'zustand';

export type NetworkType = 'wifi' | 'cellular' | 'ethernet' | 'vpn' | 'unknown' | 'none';

interface NetworkState {
  isOnline: boolean;
  type: NetworkType;
  setOnline: (online: boolean) => void;
  setType: (type: NetworkType) => void;
}

const inferType = (t: string | null | undefined): NetworkType => {
  switch (t) {
    case 'wifi':
    case 'cellular':
    case 'ethernet':
    case 'vpn':
    case 'none':
      return t;
    default:
      return 'unknown';
  }
};

export const useNetworkStore = create<NetworkState>((set) => ({
  isOnline: true,
  type: 'unknown',
  setOnline: (isOnline) => set({ isOnline }),
  setType: (type) => set({ type: inferType(type) }),
}));
