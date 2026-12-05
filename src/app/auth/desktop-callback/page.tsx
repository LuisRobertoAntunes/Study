'use client';

import { useEffect, useState } from 'react';
import { FaCheckCircle, FaExclamationTriangle, FaExternalLinkAlt } from 'react-icons/fa';
import { SUPABASE_PC_REDIRECT } from '@/lib/supabase/client';

type CallbackState = 'checking' | 'ready' | 'error';

export default function DesktopAuthCallbackPage() {
  const [callbackState, setCallbackState] = useState<CallbackState>('checking');
  const [studyUrl, setStudyUrl] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const callbackError = params.get('error_description') || params.get('error') || params.get('error_code');
    if (callbackError) {
      setErrorMessage(callbackError);
      setCallbackState('error');
      return;
    }

    const code = params.get('code');
    if (!code) {
      setErrorMessage('O Google não retornou o código de autorização. Volte ao Study e tente novamente.');
      setCallbackState('error');
      return;
    }

    const appUrl = new URL(SUPABASE_PC_REDIRECT);
    appUrl.searchParams.set('code', code);
    setStudyUrl(appUrl.toString());
    setCallbackState('ready');
  }, []);

  const openStudy = () => {
    if (studyUrl) window.location.assign(studyUrl);
  };

  return (
    <main className="flex min-h-screen items-center justify-center bg-gray-100 px-4 py-8 dark:bg-gray-900">
      <section className="w-full max-w-lg rounded-2xl border border-gray-200 bg-white p-7 text-center shadow-lg dark:border-gray-700 dark:bg-gray-800 sm:p-9">
        <div className={`mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-full ${callbackState === 'error' ? 'bg-red-100 text-red-600 dark:bg-red-900/30 dark:text-red-300' : 'bg-green-100 text-green-600 dark:bg-green-900/30 dark:text-green-300'}`}>
          {callbackState === 'error' ? <FaExclamationTriangle size={28} /> : <FaCheckCircle size={30} />}
        </div>

        <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">
          {callbackState === 'checking' ? 'Conferindo o login' : callbackState === 'error' ? 'Não foi possível concluir o login' : 'Login do Google concluído'}
        </h1>

        {callbackState === 'checking' && (
          <p className="mt-3 text-sm text-gray-600 dark:text-gray-300" role="status">Aguarde enquanto preparamos o retorno ao Study.</p>
        )}

        {callbackState === 'error' && (
          <p className="mt-3 break-words text-sm text-red-700 dark:text-red-300" role="alert">{errorMessage}</p>
        )}

        {callbackState === 'ready' && (
          <>
            <p className="mt-3 text-sm leading-6 text-gray-600 dark:text-gray-300">
              Sua conta foi confirmada. Clique abaixo para voltar ao aplicativo Study e finalizar a entrada.
            </p>
            <button
              type="button"
              onClick={openStudy}
              className="mt-6 inline-flex items-center justify-center gap-2 rounded-xl bg-gold-600 px-5 py-3 font-semibold text-white transition hover:bg-gold-700 focus:outline-none focus:ring-2 focus:ring-gold-500 focus:ring-offset-2 dark:focus:ring-offset-gray-800"
            >
              <FaExternalLinkAlt aria-hidden="true" />
              Abrir Study
            </button>
            <p className="mt-5 text-xs text-gray-500 dark:text-gray-400">
              Depois que o Study abrir, você pode fechar esta guia do navegador.
            </p>
          </>
        )}
      </section>
    </main>
  );
}
