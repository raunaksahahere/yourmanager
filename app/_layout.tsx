import { useEffect } from 'react';
import { Slot, useRouter, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { StyleSheet, View } from 'react-native';
import { AuthProvider, useAuth } from '../lib/auth-context';
import { initializeDatabase } from '../lib/database';
import { colors } from '../constants/theme';
import '../global.css';

function RootLayoutNav() {
  const { isSignedIn, isLoading } = useAuth();
  const segments = useSegments();
  const router = useRouter();

  useEffect(() => {
    if (isLoading) return;

    const inAuthGroup = segments[0] === '(auth)';
    const inTabsGroup = segments[0] === '(tabs)';

    if (!isSignedIn && !inAuthGroup) {
      router.replace('/(auth)/login');
    } else if (isSignedIn && !inTabsGroup) {
      router.replace('/(tabs)');
    }
  }, [isSignedIn, isLoading, router, segments]);

  if (isLoading) {
    return <View style={styles.redirectingScreen} />;
  }

  const inAuthGroup = segments[0] === '(auth)';
  const inTabsGroup = segments[0] === '(tabs)';

  if ((!isSignedIn && !inAuthGroup) || (isSignedIn && !inTabsGroup)) {
    return <View style={styles.redirectingScreen} />;
  }

  return <Slot />;
}

export default function RootLayout() {
  useEffect(() => {
    // Initialize database on app start
    initializeDatabase().catch(console.error);
  }, []);

  return (
    <AuthProvider>
      <View style={{ flex: 1, backgroundColor: colors.background }}>
        <StatusBar style="light" backgroundColor={colors.background} />
        <RootLayoutNav />
      </View>
    </AuthProvider>
  );
}

const styles = StyleSheet.create({
  redirectingScreen: {
    flex: 1,
    backgroundColor: colors.background,
  },
});
