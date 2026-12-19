'use client';

import { useState } from 'react';
import { useSession } from 'next-auth/react';
import Link from 'next/link';
import { FaArrowLeft, FaUserCircle } from 'react-icons/fa';
import { useSupabaseAuth } from '@/context/SupabaseAuthContext';
import DeleteAllDataModal from '@/components/DeleteAllDataModal';

export default function PerfilPage() {
  const { data: session, update } = useSession();
  const { signOut } = useSupabaseAuth();
  const name = session?.user?.name || 'Estudante';
  const email = session?.user?.email || 'Sua jornada de estudos vive aqui.';
  const [username, setUsername] = useState(name);
  const [savingName, setSavingName] = useState(false);
  const [deletingAccount, setDeletingAccount] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleNameSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSavingName(true);
    setFeedback(null);
    setError(null);
    try {
      const response = await fetch('/api/account/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: username }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error || 'Não foi possível atualizar o nome.');
      await update({ name: result.name });
      setUsername(result.name);
      setFeedback('Nome de usuário atualizado.');
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : 'Não foi possível atualizar o nome.');
    } finally {
      setSavingName(false);
    }
  }

  async function handleDeleteAccount() {
    setIsDeleteModalOpen(false);
    setDeletingAccount(true);
    setFeedback(null);
    setError(null);
    try {
      const response = await fetch('/api/account/profile', { method: 'DELETE' });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error || 'Não foi possível excluir a conta.');
      window.localStorage.clear();
      window.sessionStorage.clear();
      await signOut();
      window.location.replace('/login');
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : 'Não foi possível excluir a conta.');
      setDeletingAccount(false);
    }
  }

  return (
    <section className="relative z-10 mx-auto max-w-5xl px-4 py-4 pb-16 md:px-0">
      <Link href="/conta" className="mb-4 inline-flex items-center gap-2 text-sm font-semibold text-gold-600 hover:text-gold-700 dark:text-gold-400 dark:hover:text-gold-300">
        <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-gold-50 dark:bg-slate-700">
          <FaArrowLeft aria-hidden="true" />
        </span>
        Voltar para minha conta
      </Link>

      <div className="flex items-center gap-4 rounded-xl border border-gray-100 bg-white p-5 text-gray-800 shadow-lg dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 md:p-6">
        <span className="inline-flex h-14 w-14 shrink-0 items-center justify-center rounded-xl border-2 border-gold-400 bg-gold-50 text-3xl text-gold-500 dark:border-gold-500 dark:bg-slate-700 dark:text-gold-300">
          <FaUserCircle aria-hidden="true" />
        </span>
        <div>
          <p className="mb-1 text-sm font-semibold uppercase tracking-wide text-gold-600 dark:text-gold-400">Seu perfil</p>
          <h1 className="text-2xl font-bold text-gray-800 dark:text-slate-100 md:text-3xl">{name}</h1>
          <p className="mt-1 text-sm text-gray-600 dark:text-slate-300">{email}</p>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-md dark:border-slate-700 dark:bg-slate-800">
          <strong className="mb-2 block text-base font-bold text-gray-800 dark:text-slate-100">Seu espaço</strong>
          <span className="mb-4 block text-sm leading-6 text-gray-600 dark:text-slate-300">Dados de estudo organizados por plano.</span>
          <form onSubmit={handleNameSubmit} className="space-y-3">
            <label htmlFor="username" className="block text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-slate-400">Nome de usuário</label>
            <div className="flex flex-col gap-2 sm:flex-row">
              <input id="username" value={username} onChange={(event) => setUsername(event.target.value)} maxLength={80} className="min-w-0 flex-1 rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-800 outline-none transition focus:border-gold-500 focus:ring-2 focus:ring-gold-200 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100" />
              <button type="submit" disabled={savingName || username.trim() === name.trim()} className="rounded-lg bg-gold-500 px-4 py-2 text-sm font-semibold text-white transition hover:bg-gold-600 disabled:cursor-not-allowed disabled:opacity-50">
                {savingName ? 'Salvando…' : 'Salvar'}
              </button>
            </div>
          </form>
        </div>
        <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-md dark:border-slate-700 dark:bg-slate-800">
          <strong className="mb-2 block text-base font-bold text-gray-800 dark:text-slate-100">Privacidade</strong>
          <span className="mb-4 block text-sm leading-6 text-gray-600 dark:text-slate-300">Seus registros permanecem no seu ambiente. Você pode apagar tudo a qualquer momento.</span>
          <button type="button" onClick={() => setIsDeleteModalOpen(true)} disabled={deletingAccount} className="rounded-lg border border-red-300 px-4 py-2 text-sm font-semibold text-red-600 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-red-500/60 dark:text-red-300 dark:hover:bg-red-950/30">
            {deletingAccount ? 'Excluindo…' : 'Excluir minha conta'}
          </button>
        </div>
      </div>
      {(feedback || error) && <p role="status" className={`mt-4 rounded-lg border px-4 py-3 text-sm ${error ? 'border-red-200 bg-red-50 text-red-700 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-300' : 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900/50 dark:bg-emerald-950/30 dark:text-emerald-300'}`}>{error || feedback}</p>}
      <DeleteAllDataModal
        isOpen={isDeleteModalOpen}
        onClose={() => setIsDeleteModalOpen(false)}
        onConfirm={handleDeleteAccount}
        title="Atenção: Exclusão permanente"
        message={<>Excluir sua conta apagará <strong>TODOS</strong> os seus dados locais e sincronizados. Esta ação não pode ser desfeita.</>}
        confirmationText="EXCLUIR CONTA"
        confirmText="Excluir conta"
      />
    </section>
  );
}
