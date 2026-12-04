'use client';

import React, { useState } from 'react';
import { signIn } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { FaGoogle } from 'react-icons/fa';
import { useSupabaseAuth } from '@/context/SupabaseAuthContext';

export default function LoginPage() {
  const router = useRouter();
  const { configured, authError, clearAuthError, loginWithPassword, startGoogleSignIn, clearSupabaseSession } = useSupabaseAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [legacyUsername, setLegacyUsername] = useState('');
  const [legacyPassword, setLegacyPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const handleSupabaseLogin = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    clearAuthError();
    setBusy(true);
    try {
      await loginWithPassword(email, password);
      router.replace('/dashboard');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Não foi possível entrar. Confira seu email e senha.');
      setBusy(false);
    }
  };

  const handleGoogleLogin = async () => {
    setError(null);
    clearAuthError();
    setBusy(true);
    try {
      await startGoogleSignIn();
      // No Electron, o login continua no navegador externo e retorna pelo deep link.
      if (typeof window !== 'undefined' && !window.electronAPI?.openSupabaseAuthUrl) setBusy(false);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Não foi possível iniciar o login Google.');
      setBusy(false);
    }
  };

  const handleLegacyLogin = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    setBusy(true);
    try {
      // Impede que uma sessão Supabase previamente persistida seja associada por engano à conta local.
      await clearSupabaseSession();
      const result = await signIn('credentials', {
        redirect: false,
        username: legacyUsername,
        password: legacyPassword,
      });
      if (result?.error) throw new Error('Credenciais locais inválidas. Verifique usuário e senha.');
      router.replace('/dashboard');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Não foi possível entrar na conta local.');
      setBusy(false);
    }
  };

  return (
    <main className="flex min-h-[calc(100vh-2rem)] items-center justify-center bg-gray-100 px-4 py-8 dark:bg-gray-900">
      <section className="w-full max-w-md rounded-2xl border border-gray-200 bg-white p-7 shadow-lg dark:border-gray-700 dark:bg-gray-800 sm:p-8">
        <div className="mb-7 text-center">
          <h1 className="text-3xl font-bold text-gray-900 dark:text-gray-100">Study</h1>
          <p className="mt-2 text-sm text-gray-600 dark:text-gray-300">Entre para acessar seus estudos em todos os seus dispositivos.</p>
        </div>

        {(error || authError) && <p role="alert" className="mb-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300">{error || authError}</p>}
        {!configured && <p className="mb-4 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800 dark:bg-amber-900/20 dark:text-amber-200">Login Supabase indisponível neste build. Configure as variáveis públicas do Supabase; a conta local antiga continua disponível abaixo.</p>}

        <button
          type="button"
          onClick={handleGoogleLogin}
          disabled={!configured || busy}
          className="flex w-full items-center justify-center gap-3 rounded-xl border border-gray-300 bg-white px-4 py-3 font-semibold text-gray-800 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-gray-600 dark:bg-gray-700 dark:text-gray-100 dark:hover:bg-gray-600"
        >
          <FaGoogle className="text-[#4285F4]" />
          Continuar com Google
        </button>

        <div className="my-5 flex items-center gap-3 text-xs uppercase tracking-wide text-gray-400"><span className="h-px flex-1 bg-gray-200 dark:bg-gray-600" />ou com email<span className="h-px flex-1 bg-gray-200 dark:bg-gray-600" /></div>

        <form onSubmit={handleSupabaseLogin} className="space-y-4">
          <div>
            <label htmlFor="email" className="mb-1.5 block text-sm font-semibold text-gray-700 dark:text-gray-200">Email</label>
            <input id="email" type="email" autoComplete="email" required value={email} onChange={event => setEmail(event.target.value)} disabled={!configured || busy} className="w-full rounded-lg border border-gray-300 bg-gray-50 px-3 py-2.5 text-gray-900 outline-none transition focus:border-gold-500 focus:ring-2 focus:ring-gold-500/20 disabled:opacity-50 dark:border-gray-600 dark:bg-gray-700 dark:text-white" />
          </div>
          <div>
            <label htmlFor="password" className="mb-1.5 block text-sm font-semibold text-gray-700 dark:text-gray-200">Senha</label>
            <input id="password" type="password" autoComplete="current-password" required value={password} onChange={event => setPassword(event.target.value)} disabled={!configured || busy} className="w-full rounded-lg border border-gray-300 bg-gray-50 px-3 py-2.5 text-gray-900 outline-none transition focus:border-gold-500 focus:ring-2 focus:ring-gold-500/20 disabled:opacity-50 dark:border-gray-600 dark:bg-gray-700 dark:text-white" />
          </div>
          <button type="submit" disabled={!configured || busy} className="w-full rounded-xl bg-gold-500 px-4 py-3 font-bold text-white transition hover:bg-gold-600 disabled:cursor-not-allowed disabled:opacity-50">
            {busy ? 'Aguarde…' : 'Entrar'}
          </button>
        </form>

        <p className="mt-5 text-center text-sm text-gray-600 dark:text-gray-300">Não tem conta? <Link href="/register" className="font-semibold text-gold-600 hover:underline dark:text-gold-400">Criar conta</Link></p>

        <details className="mt-6 border-t border-gray-200 pt-4 dark:border-gray-700">
          <summary className="cursor-pointer select-none text-sm font-medium text-gray-600 hover:text-gray-900 dark:text-gray-300 dark:hover:text-white">Entrar em uma conta local antiga deste PC</summary>
          <form onSubmit={handleLegacyLogin} className="mt-4 space-y-3">
            <div>
              <label htmlFor="legacy-username" className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-200">Nome de usuário</label>
              <input id="legacy-username" type="text" autoComplete="username" required value={legacyUsername} onChange={event => setLegacyUsername(event.target.value)} className="w-full rounded-lg border border-gray-300 bg-gray-50 px-3 py-2.5 text-gray-900 outline-none focus:border-gold-500 focus:ring-2 focus:ring-gold-500/20 dark:border-gray-600 dark:bg-gray-700 dark:text-white" />
            </div>
            <div>
              <label htmlFor="legacy-password" className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-200">Senha</label>
              <input id="legacy-password" type="password" autoComplete="current-password" required value={legacyPassword} onChange={event => setLegacyPassword(event.target.value)} className="w-full rounded-lg border border-gray-300 bg-gray-50 px-3 py-2.5 text-gray-900 outline-none focus:border-gold-500 focus:ring-2 focus:ring-gold-500/20 dark:border-gray-600 dark:bg-gray-700 dark:text-white" />
            </div>
            <button type="submit" disabled={busy} className="w-full rounded-lg border border-gray-300 px-4 py-2.5 font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-50 dark:border-gray-600 dark:text-gray-200 dark:hover:bg-gray-700">Entrar sem sincronização na nuvem</button>
          </form>
        </details>
      </section>
    </main>
  );
}
