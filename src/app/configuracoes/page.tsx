'use client';

import Link from 'next/link';
import { FaArrowLeft, FaCog } from 'react-icons/fa';
import ThemeToggleButton from '@/components/ThemeToggleButton';

export default function ConfiguracoesPage() {
  return (
    <section className="relative z-10 mx-auto max-w-5xl px-4 py-4 pb-16 md:px-0">
      <Link href="/conta" className="mb-4 inline-flex items-center gap-2 text-sm font-semibold text-gold-600 hover:text-gold-700 dark:text-gold-400 dark:hover:text-gold-300">
        <FaArrowLeft aria-hidden="true" />
        Voltar para minha conta
      </Link>

      <div className="flex items-center gap-4 rounded-xl border border-gray-100 bg-white p-5 text-gray-800 shadow-lg dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 md:p-6">
        <FaCog className="h-14 w-14 shrink-0 rounded-lg border-2 border-gold-400 bg-gold-50 p-3 text-gold-500 dark:border-gold-500 dark:bg-slate-700 dark:text-gold-300" aria-hidden="true" />
        <div>
          <p className="mb-1 text-sm font-semibold uppercase tracking-wide text-gold-600 dark:text-gold-400">Preferências</p>
          <h1 className="text-2xl font-bold text-gray-800 dark:text-slate-100 md:text-3xl">Configurações</h1>
          <p className="mt-1 text-sm text-gray-600 dark:text-slate-300">Personalize a experiência do Study Desktop.</p>
        </div>
      </div>

      <div className="mt-4 flex items-center justify-between gap-4 rounded-lg border border-gray-200 bg-white p-5 shadow-md dark:border-slate-700 dark:bg-slate-800">
        <div>
          <strong className="mb-2 block text-base font-bold text-gray-800 dark:text-slate-100">Tema da interface</strong>
          <span className="block text-sm leading-6 text-gray-600 dark:text-slate-300">Alterne entre o modo claro e escuro.</span>
        </div>
        <ThemeToggleButton />
      </div>
    </section>
  );
}
