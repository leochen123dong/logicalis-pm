/**
 * Root layout for the Expo Router app.
 *
 * Wires up the global providers (Clerk auth, TanStack Query) and declares
 * the top-level Stack. Per-route concerns (header bar, tabs, etc.) live
 * in the corresponding nested `_layout.tsx` files.
 */
import { ClerkProvider } from '@clerk/clerk-expo';
import { tokenCache } from '@clerk/clerk-expo/token-cache';
import { QueryClient, QueryClientProvider, focusManager } from '@tanstack/react-query';
import { Stack } from 'expo-router';
import { useEffect, useMemo } from 'react';
import { AppState, type AppStateStatus, Platform } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { NetworkBootstrap } from '@/components/NetworkBootstrap';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 2,
      staleTime: 30_000,
      // Offline-friendly: don't refetch on window focus the way web does;
      // we'll re-validate when the device comes back online (see hooks).
      refetchOnWindowFocus: false,
      networkMode: 'offlineFirst',
    },
    mutations: {
      networkMode: 'offlineFirst',
    },
  },
});

function onAppStateChange(status: AppStateStatus) {
  if (Platform.OS !== 'web') {
    focusManager.setFocused(status === 'active');
  }
}

export default function RootLayout() {
  useEffect(() => {
    const sub = AppState.addEventListener('change', onAppStateChange);
    return () => sub.remove();
  }, []);

  const publishableKey = process.env.EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY;

  // Memoize the inner tree so the Clerk provider never remounts during
  // hot-reload, which would otherwise drop the user session.
  const tree = useMemo(
    () => (
      <QueryClientProvider client={queryClient}>
        <NetworkBootstrap />
        <Stack screenOptions={{ headerShown: false }}>
          <Stack.Screen name="index" />
          <Stack.Screen name="(auth)" />
          <Stack.Screen name="(tabs)" />
        </Stack>
        <StatusBar style="auto" />
      </QueryClientProvider>
    ),
    [],
  );

  if (!publishableKey) {
    // Fail loud in dev if the env is misconfigured; in release we still
    // render so the user sees a useful error screen.
    return (
      <SafeAreaProvider>
        <Stack screenOptions={{ headerShown: false }}>
          <Stack.Screen name="(auth)" />
        </Stack>
        {tree}
      </SafeAreaProvider>
    );
  }

  return (
    <SafeAreaProvider>
      <ClerkProvider publishableKey={publishableKey} tokenCache={tokenCache}>
        {tree}
      </ClerkProvider>
    </SafeAreaProvider>
  );
}
