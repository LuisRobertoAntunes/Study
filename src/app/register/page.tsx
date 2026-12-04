'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { FaGoogle } from 'react-icons/fa';
import { useSupabaseAuth } from '@/context/SupabaseAuthContext';

export default function RegisterPage() {
  const router = useRouter();
  const { configured, authError, clearAuthError, registerWithPassword, startGoogleSignIn } = useSupabaseAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError('');
    setSuccess('');
    clearAuthError();
    if (password !== confirmPassword) {
      setError('As senhas não coincidem.');
      return;
    }
    setBusy(true);
    try {
      const signedIn = await registerWithPassword(email, password);
      if (signedIn) {
        router.replace('/dashboard');
      } else {
        setSuccess('Conta criada. Confira seu email para confirmar o cadastro e depois faça login.');
        setBusy(false);
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Não foi possível criar a conta.');
      setBusy(false);
    }
  };

  const handleGoogle = async () => {
    setError('');
    setBusy(true);
    try {
      await startGoogleSignIn();
      if (typeof window !== 'undefined' && !window.electronAPI?.openSupabaseAuthUrl) setBusy(false);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Não foi possível iniciar o login Google.');
      setBusy(false);
    }
  };

  return (
    <main className="flex min-h-[calc(100vh-2rem)] items-center justify-center bg-gray-100 px-4 py-8 dark:bg-gray-900">
      <section className="w-full max-w-md rounded-2xl border border-gray-200 bg-white p-7 shadow-lg dark:border-gray-700 dark:bg-gray-800 sm:p-8">
        <div className="mb-7 text-center">
          <h1 className="text-3xl font-bold text-gray-900 dark:text-gray-100">Criar conta no Study</h1>
          <p className="mt-2 text-sm text-gray-600 dark:text-gray-300">Use a mesma conta para sincronizar seus dados entre dispositivos.</p>
        </div>
        {(error || authError) && <p role="alert" className="mb-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300">{error || authError}</p>}
        {success && <p role="status" className="mb-4 rounded-lg border border-green-200 bg-green-50 px-3 py-2 text-sm text-green-800 dark:border-green-900 dark:bg-green-950/30 dark:text-green-300">{success}</p>}
        {!configured && <p className="mb-4 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800 dark:bg-amber-900/20 dark:text-amber-200">Cadastro Supabase indisponível neste build. Configure as variáveis públicas do Supabase.</p>}
        <button type="button" onClick={handleGoogle} disabled={!configured || busy} className="flex w-full items-center justify-center gap-3 rounded-xl border border-gray-300 bg-white px-4 py-3 font-semibold text-gray-800 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-gray-600 dark:bg-gray-700 dark:text-gray-100 dark:hover:bg-gray-600">
          <FaGoogle className="text-[#4285F4]" />Continuar com Google
        </button>
        <div className="my-5 flex items-center gap-3 text-xs uppercase tracking-wide text-gray-400"><span className="h-px flex-1 bg-gray-200 dark:bg-gray-600" />ou com email<span className="h-px flex-1 bg-gray-200 dark:bg-gray-600" /></div>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="register-email" className="mb-1.5 block text-sm font-semibold text-gray-700 dark:text-gray-200">Email</label>
            <input id="register-email" type="email" autoComplete="email" required value={email} onChange={event => setEmail(event.target.value)} disabled={!configured || busy} className="w-full rounded-lg border border-gray-300 bg-gray-50 px-3 py-2.5 text-gray-900 outline-none focus:border-gold-500 focus:ring-2 focus:ring-gold-500/20 disabled:opacity-50 dark:border-gray-600 dark:bg-gray-700 dark:text-white" />
          </div>
          <div>
            <label htmlFor="register-password" className="mb-1.5 block text-sm font-semibold text-gray-700 dark:text-gray-200">Senha</label>
            <input id="register-password" type="password" autoComplete="new-password" minLength={6} required value={password} onChange={event => setPassword(event.target.value)} disabled={!configured || busy} className="w-full rounded-lg border border-gray-300 bg-gray-50 px-3 py-2.5 text-gray-900 outline-none focus:border-gold-500 focus:ring-2 focus:ring-gold-500/20 disabled:opacity-50 dark:border-gray-600 dark:bg-gray-700 dark:text-white" />
          </div>
          <div>
            <label htmlFor="confirm-password" className="mb-1.5 block text-sm font-semibold text-gray-700 dark:text-gray-200">Confirmar senha</label>
            <input id="confirm-password" type="password" autoComplete="new-password" minLength={6} required value={confirmPassword} onChange={event => setConfirmPassword(event.target.value)} disabled={!configured || busy} className="w-full rounded-lg border border-gray-300 bg-gray-50 px-3 py-2.5 text-gray-900 outline-none focus:border-gold-500 focus:ring-2 focus:ring-gold-500/20 disabled:opacity-50 dark:border-gray-600 dark:bg-gray-700 dark:text-white" />
          </div>
          <button type="submit" disabled={!configured || busy} className="w-full rounded-xl bg-gold-500 px-4 py-3 font-bold text-white transition hover:bg-gold-600 disabled:cursor-not-allowed disabled:opacity-50">{busy ? 'Aguarde…' : 'Criar conta'}</button>
        </form>
        <p className="mt-5 text-center text-sm text-gray-600 dark:text-gray-300">Já tem conta? <Link href="/login" className="font-semibold text-gold-600 hover:underline dark:text-gold-400">Entrar</Link></p>
      </section>
    </main>
  );
}
