import { createClient } from '@supabase/supabase-js';
import * as SecureStore from 'expo-secure-store';
import * as WebBrowser from 'expo-web-browser';
import { makeRedirectUri } from 'expo-auth-session';

// ============================================
// SUPABASE CONFIGURATION
// ============================================
const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL ?? '';
const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? '';

// Custom storage adapter using expo-secure-store
const ExpoSecureStoreAdapter = {
  getItem: async (key: string): Promise<string | null> => {
    try {
      return await SecureStore.getItemAsync(key);
    } catch {
      return null;
    }
  },
  setItem: async (key: string, value: string): Promise<void> => {
    try {
      await SecureStore.setItemAsync(key, value);
    } catch (error) {
      console.error('SecureStore setItem error:', error);
    }
  },
  removeItem: async (key: string): Promise<void> => {
    try {
      await SecureStore.deleteItemAsync(key);
    } catch (error) {
      console.error('SecureStore removeItem error:', error);
    }
  },
};

// ============================================
// SUPABASE CLIENT
// ============================================
export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    storage: ExpoSecureStoreAdapter,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});

// Complete any pending web browser auth sessions
WebBrowser.maybeCompleteAuthSession();

// ============================================
// GITHUB OAUTH SIGN IN
// ============================================
export async function signInWithGitHub(): Promise<{
  error: string | null;
}> {
  try {
    // Create redirect URI for Expo
    const redirectUri = makeRedirectUri({
      scheme: 'yourmanager',
      path: 'auth/callback',
    });

    const { data, error } = await supabase.auth.signInWithOAuth({
      provider: 'github',
      options: {
        redirectTo: redirectUri,
        scopes: 'read:user user:email repo',
        skipBrowserRedirect: true,
      },
    });

    if (error) {
      return { error: error.message };
    }

    if (!data.url) {
      return { error: 'No authorization URL received' };
    }

    // Open browser for authentication
    const result = await WebBrowser.openAuthSessionAsync(
      data.url,
      redirectUri
    );

    if (result.type === 'success' && result.url) {
      // Parse the callback URL manually (React Native URL polyfill has limited support)
      const callbackUrl = result.url;
      
      // Helper to extract params from URL
      const getParam = (url: string, key: string): string | null => {
        // Check hash fragment first (#access_token=...)
        const hashIndex = url.indexOf('#');
        if (hashIndex !== -1) {
          const hashStr = url.substring(hashIndex + 1);
          const hashMatch = hashStr.match(new RegExp(`${key}=([^&]*)`));
          if (hashMatch) return decodeURIComponent(hashMatch[1]);
        }
        // Check query params (?code=...)
        const queryIndex = url.indexOf('?');
        if (queryIndex !== -1) {
          const queryStr = url.substring(queryIndex + 1);
          const queryMatch = queryStr.match(new RegExp(`${key}=([^&#]*)`));
          if (queryMatch) return decodeURIComponent(queryMatch[1]);
        }
        return null;
      };

      // For hash-based URLs (#access_token=...)
      const accessToken = getParam(callbackUrl, 'access_token');
      const refreshToken = getParam(callbackUrl, 'refresh_token');

      if (accessToken && refreshToken) {
        const { error: sessionError } = await supabase.auth.setSession({
          access_token: accessToken,
          refresh_token: refreshToken,
        });

        if (sessionError) {
          return { error: sessionError.message };
        }
        return { error: null };
      }

      // For code-based URLs (?code=...)
      const code = getParam(callbackUrl, 'code');
      if (code) {
        const { error: exchangeError } = await supabase.auth.exchangeCodeForSession(code);
        if (exchangeError) {
          return { error: exchangeError.message };
        }
        return { error: null };
      }

      // Check for error in URL
      const errorParam = getParam(callbackUrl, 'error');
      const errorDescription = getParam(callbackUrl, 'error_description');
      
      if (errorParam) {
        return { error: errorDescription || errorParam };
      }

      return { error: 'No authentication data received' };
    } else if (result.type === 'cancel') {
      return { error: 'Sign in cancelled' };
    } else {
      return { error: 'Sign in failed' };
    }
  } catch (error) {
    console.error('GitHub sign in error:', error);
    return {
      error: error instanceof Error ? error.message : 'Unknown error occurred',
    };
  }
}

// ============================================
// SIGN OUT
// ============================================
export async function signOut(): Promise<{ error: string | null }> {
  try {
    const { error } = await supabase.auth.signOut();
    if (error) {
      return { error: error.message };
    }
    return { error: null };
  } catch (error) {
    console.error('Sign out error:', error);
    return {
      error: error instanceof Error ? error.message : 'Unknown error occurred',
    };
  }
}

// ============================================
// GET GITHUB ACCESS TOKEN
// ============================================
export async function getGitHubToken(): Promise<string | null> {
  try {
    const { data: { session } } = await supabase.auth.getSession();
    return session?.provider_token ?? null;
  } catch {
    return null;
  }
}
