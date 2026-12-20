'use client';

import { useEffect, useMemo, useState } from 'react';
import type { ComponentType } from 'react';
import Link from 'next/link';
import {
  FaArrowLeft,
  FaBookOpen,
  FaBrain,
  FaBolt,
  FaCertificate,
  FaCalendarAlt,
  FaChartBar,
  FaCheck,
  FaClock,
  FaCoffee,
  FaCrown,
  FaDumbbell,
  FaFire,
  FaFolder,
  FaGamepad,
  FaGem,
  FaGraduationCap,
  FaHourglass,
  FaInfinity,
  FaKey,
  FaLightbulb,
  FaLaptop,
  FaLock,
  FaMedal,
  FaMountain,
  FaPencilAlt,
  FaRedo,
  FaRocket,
  FaSeedling,
  FaShieldAlt,
  FaStar,
  FaFlag,
  FaBullseye,
  FaTrophy,
  FaMagic,
} from 'react-icons/fa';
import { useData } from '../../context/DataContext';
import {
  calculateAchievementProgress,
  mergeStoredAchievementUnlocks,
  type AchievementCategory,
  type AchievementIcon,
  type AchievementProgress,
} from '../../lib/achievements';

const iconMap: Record<AchievementIcon, ComponentType<{ className?: string; 'aria-hidden'?: boolean }>> = {
  seedling: FaSeedling,
  book: FaBookOpen,
  clock: FaClock,
  calendar: FaCalendarAlt,
  fire: FaFire,
  repeat: FaRedo,
  medal: FaMedal,
  crown: FaCrown,
  star: FaStar,
  bolt: FaBolt,
  shield: FaShieldAlt,
  brain: FaBrain,
  coffee: FaCoffee,
  graduation: FaGraduationCap,
  pencil: FaPencilAlt,
  check: FaCheck,
  rocket: FaRocket,
  gem: FaGem,
  infinity: FaInfinity,
  mountain: FaMountain,
  flag: FaFlag,
  hourglass: FaHourglass,
  laptop: FaLaptop,
  gamepad: FaGamepad,
  key: FaKey,
  dumbbell: FaDumbbell,
  lightbulb: FaLightbulb,
  certificate: FaCertificate,
  folder: FaFolder,
  chart: FaChartBar,
  target: FaBullseye,
  wand: FaMagic,
};

const categoryLabels: Record<AchievementCategory, string> = {
  facil: 'Fáceis',
  media: 'Médias',
  dificil: 'Difíceis',
  lendaria: 'Lendárias',
};

const categoryStyles: Record<AchievementCategory, string> = {
  facil: 'border-emerald-300 bg-emerald-50 text-emerald-700 dark:border-emerald-700 dark:bg-emerald-950/30 dark:text-emerald-300',
  media: 'border-blue-300 bg-blue-50 text-blue-700 dark:border-blue-700 dark:bg-blue-950/30 dark:text-blue-300',
  dificil: 'border-purple-300 bg-purple-50 text-purple-700 dark:border-purple-700 dark:bg-purple-950/30 dark:text-purple-300',
  lendaria: 'border-amber-300 bg-amber-50 text-amber-700 dark:border-amber-700 dark:bg-amber-950/30 dark:text-amber-300',
};

const categoryCardStyles: Record<AchievementCategory, string> = {
  facil: 'border border-emerald-300 bg-white dark:border-emerald-800 dark:bg-slate-800',
  media: 'border border-blue-300 bg-white dark:border-blue-800 dark:bg-slate-800',
  dificil: 'border-2 border-purple-500 bg-purple-50/70 dark:border-purple-500 dark:bg-purple-950/35',
  lendaria: 'border-2 border-amber-400 bg-amber-100/80 dark:border-amber-400 dark:bg-amber-950/45',
};

const rewardLabels = {
  facil: 'Moldura verde',
  media: 'Moldura azul',
  dificil: 'Moldura roxa',
  lendaria: 'Coroa lendária',
};

const filters: Array<'todos' | AchievementCategory> = ['todos', 'facil', 'media', 'dificil', 'lendaria'];

function formatUnlockDate(date?: string): string {
  if (!date) return '';
  const [year, month, day] = date.split('-');
  return `${day}/${month}/${year}`;
}

function formatProgress(achievement: AchievementProgress): string {
  const { target, metric } = achievement.definition;
  const value = achievement.progress;
  if (metric === 'studyMinutes') {
    const currentHours = Math.floor(value / 60);
    const targetHours = Math.floor(target / 60);
    return `${currentHours}h / ${targetHours}h`;
  }
  return `${value} / ${target}`;
}

export default function ConquistasPage() {
  const { studyRecords, reviewRecords, loading } = useData();
  const [achievements, setAchievements] = useState<AchievementProgress[]>([]);
  const [activeFilter, setActiveFilter] = useState<'todos' | AchievementCategory>('todos');

  useEffect(() => {
    if (loading) return;
    const currentProgress = calculateAchievementProgress(studyRecords, reviewRecords);
    setAchievements(mergeStoredAchievementUnlocks(currentProgress).achievements);
  }, [loading, studyRecords, reviewRecords]);

  const filteredAchievements = useMemo(
    () => activeFilter === 'todos'
      ? achievements
      : achievements.filter(achievement => achievement.definition.category === activeFilter),
    [achievements, activeFilter],
  );

  const unlockedCount = achievements.filter(achievement => achievement.unlocked).length;
  const overallProgress = achievements.length > 0 ? Math.round((unlockedCount / achievements.length) * 100) : 0;

  return (
    <section className="relative z-10 mx-auto max-w-6xl px-4 py-4 pb-16 md:px-0">
      <Link href="/conta" className="mb-4 inline-flex items-center gap-2 text-sm font-semibold text-gold-600 hover:text-gold-700 dark:text-gold-400 dark:hover:text-gold-300">
        <FaArrowLeft aria-hidden="true" />
        Voltar para minha conta
      </Link>

      <div className="flex items-center gap-4 rounded-xl border border-gray-100 bg-white p-5 text-gray-800 shadow-lg dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 md:p-6">
        <span className="inline-flex h-14 w-14 shrink-0 items-center justify-center rounded-full border-2 border-gold-400 bg-gold-50 text-2xl text-gold-500 dark:border-gold-500 dark:bg-slate-700 dark:text-gold-300">
          <FaTrophy aria-hidden="true" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="mb-1 text-sm font-semibold uppercase tracking-wide text-gold-600 dark:text-gold-400">Colecione seus marcos</p>
          <h1 className="text-2xl font-bold text-gray-800 dark:text-slate-100 md:text-3xl">Conquistas</h1>
          <p className="mt-1 text-sm text-gray-600 dark:text-slate-300">Cada sessão estudada faz sua jornada crescer.</p>
          <div className="mt-4 h-2 overflow-hidden rounded-full bg-gray-200 dark:bg-slate-700">
            <div className="h-full rounded-full bg-gradient-to-r from-gold-400 to-gold-600 transition-all duration-700" style={{ width: `${overallProgress}%` }} />
          </div>
        </div>
        <div className="hidden text-right sm:block">
          <p className="text-3xl font-black text-gold-500">{unlockedCount}</p>
          <p className="text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-slate-400">de {achievements.length} desbloqueadas</p>
        </div>
      </div>

      <div className="mt-5 flex flex-wrap gap-2" role="tablist" aria-label="Filtrar conquistas">
        {filters.map(filter => {
          const label = filter === 'todos' ? 'Todas' : categoryLabels[filter];
          return (
            <button
              key={filter}
              type="button"
              role="tab"
              aria-selected={activeFilter === filter}
              onClick={() => setActiveFilter(filter)}
              className={`rounded-full border px-4 py-2 text-sm font-bold transition ${activeFilter === filter ? 'border-gold-500 bg-gold-500 text-white shadow-md' : 'border-gray-200 bg-white text-gray-600 hover:border-gold-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'}`}
            >
              {label}
            </button>
          );
        })}
      </div>

      <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {filteredAchievements.map(achievement => {
          const Icon = iconMap[achievement.definition.icon];
          const category = achievement.definition.category;
          const percentage = Math.min(100, Math.round((achievement.progress / achievement.definition.target) * 100));

          return (
            <article
              key={achievement.definition.id}
              className={`relative overflow-hidden rounded-xl p-5 shadow-md transition hover:-translate-y-0.5 hover:shadow-lg ${categoryCardStyles[category]}`}
            >
              <div className="flex items-start gap-4">
                <div className={`pixel-icon flex h-14 w-14 shrink-0 items-center justify-center rounded-lg border-2 ${achievement.unlocked ? 'border-slate-700 bg-slate-900 text-white dark:border-slate-200 dark:bg-slate-950' : 'border-slate-300 bg-slate-100 text-slate-400 dark:border-slate-600 dark:bg-slate-700 dark:text-slate-500'}`}>
                  {achievement.unlocked ? <Icon className="text-2xl" /> : <FaLock className="text-xl" aria-hidden="true" />}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <h2 className="text-base font-bold text-gray-800 dark:text-slate-100">{achievement.definition.name}</h2>
                    <span className={`shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase ${categoryStyles[category]}`}>{categoryLabels[category]}</span>
                  </div>
                  <p className="mt-1 text-sm leading-5 text-gray-600 dark:text-slate-300">{achievement.definition.description}</p>
                </div>
              </div>

              <div className="mt-5">
                <div className="mb-1 flex justify-between text-xs font-semibold text-gray-500 dark:text-slate-400">
                  <span>{achievement.unlocked ? 'Conquistada' : 'Progresso'}</span>
                  <span>{formatProgress(achievement)}</span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-gray-200 dark:bg-slate-700">
                  <div className={`h-full rounded-full transition-all duration-700 ${achievement.unlocked ? 'bg-gradient-to-r from-gold-400 to-gold-600' : 'bg-blue-400'}`} style={{ width: `${percentage}%` }} />
                </div>
              </div>

              <div className="mt-4 flex items-center justify-between gap-3 border-t border-gray-100 pt-3 text-xs dark:border-slate-700">
                <span className="flex items-center gap-1 font-semibold text-gray-500 dark:text-slate-400">
                  {achievement.unlocked ? <FaCrown className="text-gold-500" aria-hidden="true" /> : <FaMedal className="text-gray-400" aria-hidden="true" />}
                  {rewardLabels[category]}
                </span>
                {achievement.unlocked ? (
                  <time dateTime={achievement.unlockedAt} className="font-semibold text-gold-600 dark:text-gold-400">{formatUnlockDate(achievement.unlockedAt)}</time>
                ) : (
                  <span className="text-gray-400 dark:text-slate-500">Ainda bloqueada</span>
                )}
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
