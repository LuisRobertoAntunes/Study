'use client';

import { useSession } from 'next-auth/react';
import Link from 'next/link';
import { FaArrowLeft, FaUserCircle } from 'react-icons/fa';

export default function PerfilPage() {
  const { data: session } = useSession();
  const name = session?.user?.name || 'Estudante';
  const email = session?.user?.email || 'Sua jornada de estudos vive aqui.';

  return (
    <section className="relative z-10 mx-auto max-w-5xl px-4 py-4 pb-16 md:px-0">
      <Link href="/conta" className="mb-4 inline-flex items-center gap-2 text-sm font-semibold text-gold-600 hover:text-gold-700 dark:text-gold-400 dark:hover:text-gold-300">
        <FaArrowLeft aria-hidden="true" />
        Voltar para minha conta
      </Link>

      <div className="flex items-center gap-4 rounded-xl border border-gray-100 bg-white p-5 text-gray-800 shadow-lg dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 md:p-6">
        <FaUserCircle className="h-14 w-14 shrink-0 rounded-lg border-2 border-gold-400 bg-gold-50 p-2 text-gold-500 dark:border-gold-500 dark:bg-slate-700 dark:text-gold-300" aria-hidden="true" />
        <div>
          <p className="mb-1 text-sm font-semibold uppercase tracking-wide text-gold-600 dark:text-gold-400">Seu perfil</p>
          <h1 className="text-2xl font-bold text-gray-800 dark:text-slate-100 md:text-3xl">{name}</h1>
          <p className="mt-1 text-sm text-gray-600 dark:text-slate-300">{email}</p>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="rounded-lg border border-gray-200 bg-white p-5 shadow-md dark:border-slate-700 dark:bg-slate-800">
          <strong className="mb-2 block text-base font-bold text-gray-800 dark:text-slate-100">Seu espaço</strong>
          <span className="block text-sm leading-6 text-gray-600 dark:text-slate-300">Dados de estudo organizados por plano.</span>
        </div>
        <div className="rounded-lg border border-gray-200 bg-white p-5 shadow-md dark:border-slate-700 dark:bg-slate-800">
          <strong className="mb-2 block text-base font-bold text-gray-800 dark:text-slate-100">Privacidade</strong>
          <span className="block text-sm leading-6 text-gray-600 dark:text-slate-300">Seus registros permanecem no seu ambiente.</span>
        </div>
      </div>
    </section>
  );
}
