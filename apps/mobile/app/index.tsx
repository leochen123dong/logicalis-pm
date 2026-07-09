/**
 * Entry route. Redirects to either the auth flow or the authenticated
 * tab bar based on the current Clerk session.
 */
import { Redirect } from 'expo-router';
import { useAuth } from '@clerk/clerk-expo';
import { LoadingView } from '@/components/LoadingView';

export default function Index() {
  const { isSignedIn, isLoaded } = useAuth();

  if (!isLoaded) {
    return <LoadingView />;
  }

  return isSignedIn ? <Redirect href="/(tabs)/tickets" /> : <Redirect href="/(auth)/sign-in" />;
}
