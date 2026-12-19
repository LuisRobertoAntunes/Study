'use client';

import Link from 'next/link';
import { useSession } from 'next-auth/react';
import { FaArrowLeft, FaBookOpen, FaCalendarCheck, FaClock, FaUser } from 'react-icons/fa';
import { useData } from '@/context/DataContext';
import { useSupabaseAuth } from '@/context/SupabaseAuthContext';

function formatStudyTime(milliseconds: number) {
  const totalMinutes = Math.floor(Math.max(0, milliseconds || 0) / 60000);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  return `${hours}h ${minutes}min`;
}

export default function ProfilePage() {
  const { data: session } = useSession();
  const { user } = useSupabaseAuth();
  const { stats } = useData();

  const sessionUser = session?.user as { name?: string | null; email?: string | null; image?: string | null } | undefined;
  const profileName = user?.user_metadata?.full_name
    || user?.user_metadata?.name
    || sessionUser?.name
    || sessionUser?.email?.split('@')[0]
    || 'Visitante do Study';
  const email = user?.email || sessionUser?.email || 'Perfil de demonstração';
  const createdAt = user?.created_at ? new Date(user.created_at) : null;
  const memberSince = createdAt && !Number.isNaN(createdAt.getTime())
    ? new Intl.DateTimeFormat('pt-BR', { month: 'long', year: 'numeric' }).format(createdAt)
    : 'Jornada em andamento';
  const initials = profileName.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]).join('').toUpperCase();

  return (
    <main className="pixel-page">
      <div className="pixel-page-heading">
        <span className="pixel-eyebrow">SEU DIÁRIO DE JORNADA</span>
        <h1>Meu perfil</h1>
        <p>Uma pequena pausa para ver o quanto você já cresceu.</p>
      </div>

      <section className="pixel-panel" aria-label="Informações do perfil">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
          <div className="pixel-profile-avatar" aria-label={`Iniciais de ${profileName}`}>{initials || 'S'}</div>
          <div className="min-w-0 flex-1">
            <span className="pixel-eyebrow">ESTUDANTE</span>
            <h2 className="m-0 text-3xl font-bold leading-tight">{profileName}</h2>
            <p className="m-0 break-all text-lg text-gray-600 dark:text-gray-300">{email}</p>
            <p className="mt-1 flex items-center gap-2 text-lg text-gray-600 dark:text-gray-300">
              <FaCalendarCheck aria-hidden="true" /> No Study desde {memberSince}
            </p>
          </div>
          <div className="flex items-center gap-2 self-start border-2 border-[#b8a06e] bg-[#f2e4b8] px-3 py-2 text-lg text-[#536d45] dark:bg-[#425744] dark:text-[#f2ebd2]">
            <FaUser aria-hidden="true" /> Perfil de estudante
          </div>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-3" aria-label="Resumo dos estudos">
          <div className="pixel-stat-card">
            <strong><FaClock className="inline-block align-[-2px] text-base" aria-hidden="true" /> {formatStudyTime(stats.totalStudyTime)}</strong>
            <span>Tempo total de estudo</span>
          </div>
          <div className="pixel-stat-card">
            <strong><FaBookOpen className="inline-block align-[-2px] text-base" aria-hidden="true" /> {stats.totalQuestions || 0}</strong>
            <span>Questões respondidas</span>
          </div>
          <div className="pixel-stat-card">
            <strong>{stats.uniqueStudyDays || 0}</strong>
            <span>Dias de estudo registrados</span>
          </div>
        </div>
      </section>

      <div className="mt-5 flex flex-wrap gap-3">
        <Link href="/conquistas" className="pixel-action">Ver minhas conquistas</Link>
        <Link href="/dashboard" className="pixel-action !border-[#806447] !bg-[#e8dcba] !text-[#34402d] dark:!bg-[#425744] dark:!text-[#f2ebd2]">
          <FaArrowLeft aria-hidden="true" /> Voltar ao Study
        </Link>
      </div>
    </main>
  );
}
