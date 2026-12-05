'use client';

import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type { Session, User } from '@supabase/supabase-js';
import { signIn as nextAuthSignIn, signOut as nextAuthSignOut, useSession } from 'next-auth/react';
import { getSupabaseClient, isSupabaseConfigured, SUPABASE_PC_BROWSER_CALLBACK, SUPABASE_PC_REDIRECT } from '@/lib/supabase/client';

interface SupabaseAuthContextValue {
  configured: boolean;
  loading: boolean;
  session: Session | null;
  user: User | null;
  authError: string | null;
  clearAuthError: () => void;
  loginWithPassword: (email: string, password: string) => Promise<void>;
  registerWithPassword: (email: string, password: string) => Promise<boolean>;
  startGoogleSignIn: () => Promise<void>;
  completeOAuthCallback: (url: string) => Promise<Session>;
  clearSupabaseSession: () => Promise<void>;
  signOut: () => Promise<void>;
}

const SupabaseAuthContext = createContext<SupabaseAuthContextValue | undefined>(undefined);

function authErrorFromUrl(url: URL): string | null {
  const description = url.searchParams.get('error_description') || url.searchParams.get('error');
  return description;
}

export function SupabaseAuthProvider({ children }: { children: React.ReactNode }) {
  const client = getSupabaseClient();
  const { data: nextAuthSession, status: nextAuthStatus } = useSession();
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(Boolean(client));
  const [authError, setAuthError] = useState<string | null>(null);
  const bridgePromiseRef = useRef<{ accessToken: string; promise: Promise<void> } | null>(null);

  const establishNextAuthSession = useCallback(async (nextSession: Session) => {
    const pending = bridgePromiseRef.current;
    if (pending?.accessToken === nextSession.access_token) return pending.promise;

    const promise = (async () => {
      const result = await nextAuthSignIn('supabase', {
        accessToken: nextSession.access_token,
        redirect: false,
      });
      if (result?.error) {
        throw new Error('O Supabase autenticou, mas não foi possível iniciar a sessão local do Study. Tente novamente.');
      }
    })();
    bridgePromiseRef.current = { accessToken: nextSession.access_token, promise };
    try {
      await promise;
    } catch (error) {
      if (bridgePromiseRef.current?.accessToken === nextSession.access_token) bridgePromiseRef.current = null;
      throw error;
    }
  }, []);

  const completeOAuthCallback = useCallback(async (callbackUrl: string) => {
    if (!client) throw new Error('A integração Supabase não está configurada neste build.');
    const parsedUrl = new URL(callbackUrl);
    const callbackError = authErrorFromUrl(parsedUrl);
    if (callbackError) throw new Error(callbackError);

    const code = parsedUrl.searchParams.get('code');
    if (!code) throw new Error('O retorno do login Google não trouxe o código de autorização.');

    const { data, error } = await client.auth.exchangeCodeForSession(code);
    if (error) throw error;
    if (!data.session) throw new Error('O Supabase não retornou uma sessão válida.');

    await establishNextAuthSession(data.session);
    setAuthError(null);
    return data.session;
  }, [client, establishNextAuthSession]);

  useEffect(() => {
    if (!client) {
      setLoading(false);
      return;
    }

    let active = true;
    const { data: { subscription } } = client.auth.onAuthStateChange((_event, nextSession) => {
      if (!active) return;
      setSession(nextSession);
      setAuthError(null);
    });

    void client.auth.getSession().then(({ data, error }) => {
      if (!active) return;
      setSession(data.session);
      if (error) setAuthError(error.message);
      setLoading(false);
    }).catch((error: unknown) => {
      if (!active) return;
      setAuthError(error instanceof Error ? error.message : 'Não foi possível recuperar a sessão Supabase.');
      setLoading(false);
    });

    let removeElectronListener: (() => void) | undefined;
    if (typeof window !== 'undefined' && window.electronAPI?.onSupabaseAuthUrl) {
      removeElectronListener = window.electronAPI.onSupabaseAuthUrl((url) => {
        if (!url.startsWith(SUPABASE_PC_REDIRECT)) return;
        void completeOAuthCallback(url).then(() => {
          if (active) {
            window.location.replace('/dashboard');
          }
        }).catch((error: unknown) => {
          if (active) setAuthError(error instanceof Error ? error.message : 'Não foi possível concluir o login Google.');
        });
      });
    }

    return () => {
      active = false;
      subscription.unsubscribe();
      removeElectronListener?.();
    };
  }, [client, completeOAuthCallback]);

  const loginWithPassword = useCallback(async (email: string, password: string) => {
    if (!client) throw new Error('A integração Supabase não está configurada neste build.');
    const { data, error } = await client.auth.signInWithPassword({ email: email.trim(), password });
    if (error) throw error;
    if (!data.session) throw new Error('O Supabase não retornou uma sessão válida.');
    await establishNextAuthSession(data.session);
  }, [client, establishNextAuthSession]);

  const registerWithPassword = useCallback(async (email: string, password: string) => {
    if (!client) throw new Error('A integração Supabase não está configurada neste build.');
    const { data, error } = await client.auth.signUp({ email: email.trim(), password });
    if (error) throw error;
    if (data.session) await establishNextAuthSession(data.session);
    return Boolean(data.session);
  }, [client, establishNextAuthSession]);

  const startGoogleSignIn = useCallback(async () => {
    if (!client) throw new Error('A integração Supabase não está configurada neste build.');
    const isElectron = typeof window !== 'undefined' && typeof window.electronAPI?.openSupabaseAuthUrl === 'function';
    const redirectTo = isElectron
      ? SUPABASE_PC_BROWSER_CALLBACK
      : `${window.location.origin}/auth/callback`;
    const { data, error } = await client.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo,
        scopes: 'openid email profile',
        skipBrowserRedirect: isElectron,
      },
    });
    if (error) throw error;

    if (isElectron) {
      if (!data.url) throw new Error('O Supabase não retornou o endereço para autenticação Google.');
      const opened = await window.electronAPI.openSupabaseAuthUrl(data.url);
      if (!opened) throw new Error('Não foi possível abrir o login Google no navegador padrão.');
    }
  }, [client]);

  const clearSupabaseSession = useCallback(async () => {
    if (!client) return;
    const { error } = await client.auth.signOut({ scope: 'local' });
    if (error) throw error;
  }, [client]);

  const signOut = useCallback(async () => {
    await clearSupabaseSession();
    await nextAuthSignOut({ callbackUrl: '/login' });
  }, [clearSupabaseSession]);

  // Se o cookie NextAuth expirou, reaproveita a sessão Supabase persistida ao voltar à tela de login.
  const currentAuthSource = (nextAuthSession?.user as { authSource?: string } | undefined)?.authSource;
  useEffect(() => {
    if (!session || loading || nextAuthStatus === 'loading') return;
    if (currentAuthSource === 'local') return;
    if (nextAuthStatus === 'authenticated' && nextAuthSession?.user?.id === session.user.id) return;
    void establishNextAuthSession(session).catch((error: unknown) => {
      setAuthError(error instanceof Error ? error.message : 'Não foi possível restaurar a sessão do Study.');
    });
  }, [session, loading, nextAuthStatus, nextAuthSession?.user?.id, currentAuthSource, establishNextAuthSession]);

  const value = useMemo(() => ({
    configured: isSupabaseConfigured,
    loading,
    session,
    user: session?.user ?? null,
    authError,
    clearAuthError: () => setAuthError(null),
    loginWithPassword,
    registerWithPassword,
    startGoogleSignIn,
    completeOAuthCallback,
    clearSupabaseSession,
    signOut,
  }), [loading, session, authError, loginWithPassword, registerWithPassword, startGoogleSignIn, completeOAuthCallback, clearSupabaseSession, signOut]);

  return <SupabaseAuthContext.Provider value={value}>{children}</SupabaseAuthContext.Provider>;
}

export function useSupabaseAuth() {
  const context = useContext(SupabaseAuthContext);
  if (!context) throw new Error('useSupabaseAuth precisa estar dentro de SupabaseAuthProvider.');
  return context;
}
