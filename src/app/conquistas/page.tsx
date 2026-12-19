'use client';

import Link from 'next/link';
import type { ReactNode } from 'react';
import { FaArrowLeft, FaBookOpen, FaBullseye, FaClock, FaFire, FaSeedling, FaStar, FaTrophy } from 'react-icons/fa';
import { useData } from '@/context/DataContext';

type Achievement = {
  id: string;
  title: string;
  description: string;
  progress: string;
  earned: boolean;
  icon: ReactNode;
};

function formatStudyTime(milliseconds: number) {
  const totalMinutes = Math.floor(Math.max(0, milliseconds || 0) / 60000);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  return `${hours}h ${minutes}min`;
}

export default function AchievementsPage() {
  const { stats, studyHours, weeklyQuestionsGoal } = useData();
  const hoursGoal = Math.max(0, Number.parseInt(studyHours, 10) || 0) * 60 * 60 * 1000;
  const questionsGoal = Math.max(0, Number.parseInt(weeklyQuestionsGoal, 10) || 0);

  const achievements: Achievement[] = [
    {
      id: 'first-session',
      title: 'Primeira semente',
      description: 'Registre sua primeira sessão de estudo.',
      progress: formatStudyTime(stats.totalStudyTime),
      earned: stats.totalStudyTime > 0,
      icon: <FaSeedling aria-hidden="true" />,
    },
    {
      id: 'five-hours',
      title: 'Raízes fortes',
      description: 'Acumule cinco horas de estudo.',
      progress: `${formatStudyTime(stats.totalStudyTime)} / 5h`,
      earned: stats.totalStudyTime >= 5 * 60 * 60 * 1000,
      icon: <FaClock aria-hidden="true" />,
    },
    {
      id: 'question-hundred',
      title: 'Colheita de questões',
      description: 'Responda 100 questões ao longo da sua jornada.',
      progress: `${stats.totalQuestions || 0} / 100 questões`,
      earned: (stats.totalQuestions || 0) >= 100,
      icon: <FaBookOpen aria-hidden="true" />,
    },
    {
      id: 'streak',
      title: 'Fogo de acampamento',
      description: 'Mantenha uma sequência de sete dias de estudo.',
      progress: `${stats.consecutiveDays || 0} / 7 dias`,
      earned: (stats.consecutiveDays || 0) >= 7,
      icon: <FaFire aria-hidden="true" />,
    },
    {
      id: 'weekly-hours',
      title: 'Semana em flor',
      description: 'Complete sua meta semanal de horas.',
      progress: `${formatStudyTime(stats.weeklyHours)} / ${hoursGoal ? `${Math.floor(hoursGoal / 3600000)}h` : 'meta não definida'}`,
      earned: hoursGoal > 0 && stats.weeklyHours >= hoursGoal,
      icon: <FaBullseye aria-hidden="true" />,
    },
    {
      id: 'weekly-questions',
      title: 'Cesta cheia',
      description: 'Complete sua meta semanal de questões.',
      progress: `${stats.weeklyQuestions || 0} / ${questionsGoal || 'meta não definida'}`,
      earned: questionsGoal > 0 && stats.weeklyQuestions >= questionsGoal,
      icon: <FaStar aria-hidden="true" />,
    },
  ];

  const earnedCount = achievements.filter((achievement) => achievement.earned).length;

  return (
    <main className="pixel-page">
      <div className="pixel-page-heading">
        <span className="pixel-eyebrow">PEQUENAS VITÓRIAS, GRANDES CAMINHOS</span>
        <h1>Minhas conquistas</h1>
        <p>Cada emblema guarda um passo que você deu nos estudos.</p>
      </div>

      <section className="pixel-panel mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between" aria-label="Resumo de conquistas">
        <div className="flex items-center gap-3">
          <span className="pixel-achievement-icon !h-12 !w-12 !flex-none text-xl"><FaTrophy aria-hidden="true" /></span>
          <div>
            <span className="pixel-eyebrow">ÁLBUM DE JORNADA</span>
            <h2 className="m-0 text-2xl font-bold">{earnedCount} de {achievements.length} emblemas encontrados</h2>
          </div>
        </div>
        <div className="h-4 w-full border-2 border-[#806447] bg-[#e2d6b4] sm:max-w-56" role="progressbar" aria-valuemin={0} aria-valuemax={achievements.length} aria-valuenow={earnedCount} aria-label="Progresso de conquistas">
          <div className="h-full bg-[#6e9854] transition-[width]" style={{ width: `${(earnedCount / achievements.length) * 100}%` }} />
        </div>
      </section>

      <section className="grid grid-cols-1 gap-3 sm:grid-cols-2" aria-label="Lista de conquistas">
        {achievements.map((achievement) => (
          <article key={achievement.id} className={`pixel-achievement-card ${achievement.earned ? 'is-earned' : 'is-locked'}`}>
            <span className="pixel-achievement-icon text-xl">{achievement.icon}</span>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="m-0 text-2xl font-bold leading-tight">{achievement.title}</h2>
                <span className="pixel-eyebrow !text-[7px]">{achievement.earned ? 'CONQUISTADO' : 'EM PROGRESSO'}</span>
              </div>
              <p className="my-1 text-lg leading-snug text-gray-600 dark:text-gray-300">{achievement.description}</p>
              <p className="m-0 text-base font-bold text-[#5d7349] dark:text-[#d5dba8]">{achievement.progress}</p>
            </div>
          </article>
        ))}
      </section>

      <div className="mt-5 flex flex-wrap gap-3">
        <Link href="/perfil" className="pixel-action">Ver meu perfil</Link>
        <Link href="/dashboard" className="pixel-action !border-[#806447] !bg-[#e8dcba] !text-[#34402d] dark:!bg-[#425744] dark:!text-[#f2ebd2]">
          <FaArrowLeft aria-hidden="true" /> Voltar ao Study
        </Link>
      </div>
    </main>
  );
}
