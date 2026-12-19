'use client';

import Link from 'next/link';
import { FaArrowLeft, FaBookOpen, FaSeedling, FaStar, FaTrophy } from 'react-icons/fa';

const achievements = [
  { icon: FaSeedling, title: 'Primeiro broto', text: 'Comece sua jornada de estudos.' },
  { icon: FaBookOpen, title: 'Guardião do edital', text: 'Organize seu primeiro edital.' },
  { icon: FaStar, title: 'Constância', text: 'Mantenha uma sequência de estudos.' },
];

export default function ConquistasPage() {
  return (
    <section className="relative z-10 mx-auto max-w-5xl px-4 py-4 pb-16 md:px-0">
      <Link href="/conta" className="mb-4 inline-flex items-center gap-2 text-sm font-semibold text-gold-600 hover:text-gold-700 dark:text-gold-400 dark:hover:text-gold-300">
        <FaArrowLeft aria-hidden="true" />
        Voltar para minha conta
      </Link>

      <div className="flex items-center gap-4 rounded-xl border border-gray-100 bg-white p-5 text-gray-800 shadow-lg dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 md:p-6">
        <FaTrophy className="h-14 w-14 shrink-0 rounded-lg border-2 border-gold-400 bg-gold-50 p-3 text-gold-500 dark:border-gold-500 dark:bg-slate-700 dark:text-gold-300" aria-hidden="true" />
        <div>
          <p className="mb-1 text-sm font-semibold uppercase tracking-wide text-gold-600 dark:text-gold-400">Colecione seus marcos</p>
          <h1 className="text-2xl font-bold text-gray-800 dark:text-slate-100 md:text-3xl">Conquistas</h1>
          <p className="mt-1 text-sm text-gray-600 dark:text-slate-300">Cada sessão estudada faz sua jornada crescer.</p>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-3">
        {achievements.map(({ icon: Icon, title, text }) => (
          <article key={title} className="rounded-lg border border-gray-200 bg-white p-5 text-center shadow-md dark:border-slate-700 dark:bg-slate-800">
            <Icon className="mx-auto mb-3 rounded-md text-3xl text-gold-500" aria-hidden="true" />
            <h2 className="mb-2 text-lg font-bold text-gray-800 dark:text-slate-100">{title}</h2>
            <p className="min-h-12 text-sm leading-6 text-gray-600 dark:text-slate-300">{text}</p>
            <span className="mt-4 inline-block rounded-md bg-gold-500 px-3 py-1 text-xs font-semibold text-white">Em progresso</span>
          </article>
        ))}
      </div>
    </section>
  );
}
