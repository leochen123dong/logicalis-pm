/**
 * Thin wrappers around the storage backends we use:
 *   - `mmkv` (fast, synchronous, binary) for hot-path data
 *     (auth token, network state, queue pointer)
 *   - `secureStore` for genuinely sensitive material (Clerk handles
 *     this for us; this is here as a fallback)
 *   - `sqlite` (via expo-sqlite) for structured offline cache
 *
 * Re-export everything from a single module so callers don't have to
 * care which backend they're hitting.
 */
import { MMKV } from 'react-native-mmkv';
import * as SecureStore from 'expo-secure-store';

export const mmkv = new MMKV({ id: 'logicalis-mobile' });

/** Type-safe key-value helpers over MMKV. */
export const storage = {
  getString(key: string): string | undefined {
    return mmkv.getString(key);
  },
  setString(key: string, value: string): void {
    mmkv.set(key, value);
  },
  getNumber(key: string): number | undefined {
    return mmkv.getNumber(key);
  },
  setNumber(key: string, value: number): void {
    mmkv.set(key, value);
  },
  getBoolean(key: string): boolean | undefined {
    return mmkv.getBoolean(key);
  },
  setBoolean(key: string, value: boolean): void {
    mmkv.set(key, value);
  },
  getJSON<T>(key: string): T | undefined {
    const raw = mmkv.getString(key);
    if (!raw) return undefined;
    try {
      return JSON.parse(raw) as T;
    } catch {
      return undefined;
    }
  },
  setJSON<T>(key: string, value: T): void {
    mmkv.set(key, JSON.stringify(value));
  },
  delete(key: string): void {
    mmkv.delete(key);
  },
  clearAll(): void {
    mmkv.clearAll();
  },
};

export { SecureStore };

/** Keys for typed access. */
export const StorageKeys = {
  AuthToken: 'auth.token',
  CurrentUser: 'auth.user',
  QueueSnapshot: 'queue.snapshot',
  LastSyncAt: 'sync.last',
  OnboardedAt: 'onboarded.at',
} as const;
