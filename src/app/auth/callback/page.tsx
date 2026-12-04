'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useSupabaseAuth } from '@/context/SupabaseAuthContext';

export default function AuthCallbackPage() {
  const router = useRouter();
  const { configured, completeOAuthCallback } = useSupabaseAuth();
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    const finish = async () => {
      if (!configured) {
        setError('A integração Supabase não está configurada neste build.');
        return;
      }
      try {
        await completeOAuthCallback(window.location.href);
        if (active) router.replace('/dashboard');
      } catch (callbackError) {
        if (active) setError(callbackError instanceof Error ? callbackError.message : 'Não foi possível concluir o login.');
      }
    };
    void finish();
    return () => { active = false; };
  }, [configured, completeOAuthCallback, router]);

  return (
    <main className="flex min-h-[60vh] items-center justify-center p-6">
      <section className="w-full max-w-md rounded-2xl border border-gray-200 bg-white p-6 text-center shadow-sm dark:border-gray-700 dark:bg-gray-800">
        <h1 className="text-xl font-bold text-gray-900 dark:text-gray-100">Concluindo o login</h1>
        {error ? (
          <>
            <p className="mt-3 break-words text-sm text-red-700 dark:text-red-300" role="alert">{error}</p>
            <button type="button" onClick={() => router.replace('/login')} className="mt-5 rounded-lg bg-gold-600 px-4 py-2 font-semibold text-white hover:bg-gold-700">Voltar ao login</button>
          </>
        ) : (
          <p className="mt-3 text-sm text-gray-600 dark:text-gray-300">Aguarde enquanto confirmamos sua conta.</p>
        )}
      </section>
    </main>
  );
}
