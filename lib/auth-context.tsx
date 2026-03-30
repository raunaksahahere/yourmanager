import React, {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
  ReactNode,
} from 'react';
import { Session, User } from '@supabase/supabase-js';
import {
  supabase,
  signInWithGitHub as supabaseSignInWithGitHub,
  signOut as supabaseSignOut,
  getGitHubToken,
} from './supabase';

// ============================================
// TYPES
// ============================================
interface AuthContextType {
  user: User | null;
  session: Session | null;
  isSignedIn: boolean;
  isLoading: boolean;
  displayName: string | null;
  userEmail: string | null;
  avatarUrl: string | null;
  githubToken: string | null;
  signInWithGitHub: () => Promise<{ error: string | null }>;
  signOut: () => Promise<{ error: string | null }>;
}

// ============================================
// CONTEXT
// ============================================
const AuthContext = createContext<AuthContextType | undefined>(undefined);

// ============================================
// PROVIDER
// ============================================
interface AuthProviderProps {
  children: ReactNode;
}

export function AuthProvider({ children }: AuthProviderProps) {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [githubToken, setGithubToken] = useState<string | null>(null);

  // Initialize session and listen to auth state changes
  useEffect(() => {
    // Get initial session
    supabase.auth.getSession().then(({ data: { session: initialSession } }) => {
      setSession(initialSession);
      setUser(initialSession?.user ?? null);
      if (initialSession?.provider_token) {
        setGithubToken(initialSession.provider_token);
      }
      setIsLoading(false);
    });

    // Listen for auth state changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (_event, newSession) => {
        setSession(newSession);
        setUser(newSession?.user ?? null);
        
        if (newSession?.provider_token) {
          setGithubToken(newSession.provider_token);
        } else if (!newSession) {
          setGithubToken(null);
        }
        
        setIsLoading(false);
      }
    );

    return () => subscription.unsubscribe();
  }, []);

  // Sign in with GitHub
  const signInWithGitHub = useCallback(async (): Promise<{ error: string | null }> => {
    setIsLoading(true);
    try {
      const result = await supabaseSignInWithGitHub();
      if (result.error) {
        return { error: result.error };
      }

      // Get GitHub token after successful sign in
      const token = await getGitHubToken();
      if (token) {
        setGithubToken(token);
      }

      return { error: null };
    } catch (error) {
      return {
        error: error instanceof Error ? error.message : 'Unknown error occurred',
      };
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Sign out
  const signOut = useCallback(async (): Promise<{ error: string | null }> => {
    setIsLoading(true);
    try {
      const result = await supabaseSignOut();
      setGithubToken(null);
      return result;
    } catch (error) {
      return {
        error: error instanceof Error ? error.message : 'Unknown error occurred',
      };
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Derived values from Supabase user metadata
  const isSignedIn = user !== null;
  const displayName = user?.user_metadata?.full_name ?? user?.user_metadata?.name ?? null;
  const userEmail = user?.email ?? null;
  const avatarUrl = user?.user_metadata?.avatar_url ?? null;

  const value: AuthContextType = {
    user,
    session,
    isSignedIn,
    isLoading,
    displayName,
    userEmail,
    avatarUrl,
    githubToken,
    signInWithGitHub,
    signOut,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// ============================================
// HOOK
// ============================================
export function useAuth(): AuthContextType {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}

// ============================================
// EXPORT TYPES
// ============================================
export type { AuthContextType };
