/**
 * Auth store. Caches the user profile (name, role, customer binding)
 * that we get from the API after Clerk login. We use this to render
 * the profile screen even when offline, and to gate UI affordances
 * based on the user's role (engineer vs. PM).
 */
import { create } from 'zustand';
import { storage, StorageKeys } from '@/lib/storage';
import type { UserRole } from '@logicalis/shared-types';

export interface CachedProfile {
  id: string;
  email: string;
  fullName: string;
  role: UserRole;
  department?: string;
  title?: string;
  avatarUrl?: string;
  boundCustomerId?: string;
}

interface AuthState {
  profile: CachedProfile | null;
  hydrated: boolean;
  setProfile: (profile: CachedProfile | null) => void;
  hydrate: () => void;
  clear: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  profile: null,
  hydrated: false,
  setProfile: (profile) => {
    if (profile) {
      storage.setJSON(StorageKeys.CurrentUser, profile);
    } else {
      storage.delete(StorageKeys.CurrentUser);
    }
    set({ profile });
  },
  hydrate: () => {
    const profile = storage.getJSON<CachedProfile>(StorageKeys.CurrentUser);
    set({ profile: profile ?? null, hydrated: true });
  },
  clear: () => {
    storage.delete(StorageKeys.CurrentUser);
    storage.delete(StorageKeys.AuthToken);
    set({ profile: null });
  },
}));
