import '../global.css';
import { useEffect } from 'react';
import { Stack, useRouter, useSegments } from 'expo-router';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { supabase } from '../lib/supabase';
import { useAuthStore } from '../store/auth-store';
import { usePushNotifications } from '../hooks/usePushNotifications';

const queryClient = new QueryClient();

export default function RootLayout() {
  try {
    const { setSession, setInitialized, session, initialized } = useAuthStore();
    const segments = useSegments();
    const router = useRouter();

    usePushNotifications();

    useEffect(() => {
      supabase.auth.getSession().then(({ data: { session } }) => {
        setSession(session);
        setInitialized(true);
      }).catch(err => {
        console.error("Auth error:", err);
        setInitialized(true);
      });

    supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
    });
  }, []);

  useEffect(() => {
    if (!initialized) return;

    try {
      const inAuthGroup = segments[0] === '(auth)';

      if (!session && !inAuthGroup) {
        // Use a timeout to ensure navigation is ready
        setTimeout(() => router.replace('/(auth)/login'), 1);
      } else if (session && inAuthGroup) {
        setTimeout(() => router.replace('/(tabs)'), 1);
      }
    } catch (e) {
      console.error("Routing error:", e);
    }
  }, [session, initialized, segments]);

    return (
      <QueryClientProvider client={queryClient}>
        <Stack screenOptions={{ headerShown: false }}>
          <Stack.Screen name="(auth)" options={{ headerShown: false }} />
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        </Stack>
      </QueryClientProvider>
    );
  } catch (error) {
    console.error("Layout crash:", error);
    return null;
  }
}
