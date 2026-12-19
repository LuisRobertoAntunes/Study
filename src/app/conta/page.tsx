'use client';

import { useSession } from 'next-auth/react';
import Link from 'next/link';
import { FaUserCircle, FaArrowLeft, FaDatabase, FaCog, FaTrophy, FaChevronRight } from 'react-icons/fa';

const accountSections = [
  { href: '/conta/perfil', title: 'Meu perfil', text: 'Seu nome, sua jornada e os detalhes da sua conta.', icon: FaUserCircle },
  { href: '/backup', title: 'Backup', text: 'Exporte ou importe seus dados de estudo com tranquilidade.', icon: FaDatabase },
  { href: '/configuracoes', title: 'Configurações', text: 'Ajuste o tema e deixe seu espaço do seu jeito.', icon: FaCog },
  { href: '/conquistas', title: 'Conquistas', text: 'Veja os marcos que você já plantou pelo caminho.', icon: FaTrophy },
];

export default function ContaPage() {
  const { data: session } = useSession();
  const displayName = session?.user?.name || 'Estudante';

  return (
    <section className="relative z-10 mx-auto max-w-5xl px-4 py-4 pb-16 md:px-0">
      <Link href="/dashboard" className="mb-4 inline-flex items-center gap-2 text-sm font-semibold text-gold-600 hover:text-gold-700 dark:text-gold-400 dark:hover:text-gold-300">
        <FaArrowLeft aria-hidden="true" />
        Voltar ao painel
      </Link>

      <div className="flex items-center gap-4 rounded-xl border border-gray-100 bg-white p-5 text-gray-800 shadow-lg dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 md:px-6">
        <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-lg border-2 border-gold-400 bg-gold-50 text-4xl text-gold-500 dark:border-gold-500 dark:bg-slate-700">
          <FaUserCircle className="rounded-md" aria-hidden="true" />
        </div>
        <div>
          <p className="mb-1 text-sm font-semibold uppercase tracking-wide text-gold-600 dark:text-gold-400">Seu cantinho no Study</p>
          <h1 className="text-2xl font-bold text-gray-800 dark:text-slate-100 md:text-3xl">Olá, {displayName.split(' ')[0]}!</h1>
          <p className="mt-1 text-sm text-gray-600 dark:text-slate-300">Que bom ter você por aqui. O que deseja acessar hoje?</p>
        </div>
      </div>

      <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
        {accountSections.map(({ href, title, text, icon: Icon }) => (
          <Link
            href={href}
            className="group flex min-h-28 items-center gap-4 rounded-xl border border-gray-200 bg-white p-4 text-gray-800 shadow-md transition hover:-translate-y-0.5 hover:border-gold-400 hover:bg-gray-50 hover:shadow-lg dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:border-gold-500 dark:hover:bg-slate-700"
            key={href}
          >
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg border-2 border-gold-400 bg-gold-50 text-xl text-gold-600 dark:border-gold-500 dark:bg-slate-700 dark:text-gold-300">
              <Icon className="rounded-md" aria-hidden="true" />
            </span>
            <span className="flex min-w-0 flex-col gap-1">
              <strong className="text-base font-bold text-gray-800 dark:text-slate-100">{title}</strong>
              <span className="text-sm leading-6 text-gray-600 dark:text-slate-300">{text}</span>
            </span>
            <FaChevronRight className="ml-auto shrink-0 rounded-md text-sm text-gray-400 transition-transform group-hover:translate-x-1 dark:text-slate-500" aria-hidden="true" />
          </Link>
        ))}
      </div>
    </section>
  );
}
