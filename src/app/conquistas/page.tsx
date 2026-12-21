'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  Award,
  BookOpen,
  Brain,
  CalendarDays,
  ChartColumn,
  CheckCircle2,
  Clock3,
  Coffee,
  Dumbbell,
  Flame,
  Flag,
  FolderOpen,
  Gem,
  GraduationCap,
  Hourglass,
  Infinity as InfinityIcon,
  KeyRound,
  LockKeyhole,
  Laptop,
  Library,
  Lightbulb,
  ListChecks,
  Medal,
  PencilLine,
  Puzzle,
  Repeat,
  ShieldCheck,
  Star,
  Target,
  Trophy,
  Zap,
  type LucideIcon,
} from 'lucide-react';
import { useData } from '../../context/DataContext';
import {
  calculateAchievementProgress,
  mergeStoredAchievementUnlocks,
  type AchievementCategory,
  type AchievementIcon,
  type AchievementProgress,
} from '../../lib/achievements';

const categoryLabels: Record<AchievementCategory, string> = {
  facil: 'Fáceis',
  media: 'Médias',
  dificil: 'Difíceis',
  lendaria: 'Lendárias',
};

const categoryStyles: Record<AchievementCategory, string> = {
  facil: 'border-sky-400 bg-sky-50 text-sky-900 dark:border-sky-800 dark:bg-sky-950/40 dark:text-sky-300',
  media: 'border-slate-400 bg-slate-100 text-slate-900 dark:border-slate-500 dark:bg-slate-700 dark:text-slate-200',
  dificil: 'border-purple-400 bg-purple-50 text-purple-950 dark:border-purple-700 dark:bg-purple-950/50 dark:text-purple-300',
  lendaria: 'border-amber-400 bg-amber-50 text-amber-950 dark:border-amber-500 dark:bg-amber-950/60 dark:text-amber-300',
};

const categoryAccentBarStyles: Record<AchievementCategory, string> = {
  facil: 'bg-sky-300',
  media: 'bg-gradient-to-r from-slate-300 via-slate-400 to-slate-300',
  dificil: 'bg-gradient-to-r from-purple-400 via-purple-600 to-violet-700',
  lendaria: 'bg-gradient-to-r from-amber-300 via-yellow-400 to-amber-500',
};

const categoryIconStyles: Record<AchievementCategory, string> = {
  facil: 'bg-sky-50 text-sky-600 dark:bg-sky-950/50 dark:text-sky-300',
  media: 'bg-gradient-to-br from-slate-100 to-slate-300 text-slate-700 dark:from-slate-600 dark:to-slate-700 dark:text-slate-100',
  dificil: 'bg-gradient-to-br from-purple-100 to-purple-300 text-purple-800 dark:from-purple-900 dark:to-purple-800 dark:text-purple-200',
  lendaria: 'bg-gradient-to-br from-amber-300 via-yellow-300 to-amber-500 text-amber-950 dark:from-amber-400 dark:via-yellow-500 dark:to-amber-600 dark:text-amber-950',
};

const categoryUnlockedBorderStyles: Record<AchievementCategory, string> = {
  facil: 'border-sky-500 dark:border-sky-700',
  media: 'border-slate-400 dark:border-slate-600',
  dificil: 'border-purple-500 dark:border-purple-700',
  lendaria: 'border-amber-500 dark:border-amber-600',
};

const categoryLockedIconStyles: Record<AchievementCategory, string> = {
  facil: 'bg-sky-50 text-sky-300 dark:bg-sky-950/50 dark:text-sky-400',
  media: 'bg-slate-200 text-slate-500 dark:bg-slate-700 dark:text-slate-300',
  dificil: 'bg-purple-100 text-purple-500 dark:bg-purple-950/70 dark:text-purple-300',
  lendaria: 'bg-amber-100 text-amber-600 dark:bg-amber-950/70 dark:text-amber-300',
};

const categoryProgressStyles: Record<AchievementCategory, { track: string; partial: string; complete: string }> = {
  facil: { track: 'bg-sky-100 dark:bg-slate-700', partial: 'bg-sky-300 dark:bg-sky-500', complete: 'bg-gradient-to-r from-blue-700 to-blue-900 dark:from-blue-600 dark:to-blue-800' },
  media: { track: 'bg-slate-200 dark:bg-slate-700', partial: 'bg-slate-400 dark:bg-slate-500', complete: 'bg-gradient-to-r from-slate-400 via-slate-500 to-slate-600 dark:from-slate-300 dark:via-slate-400 dark:to-slate-500' },
  dificil: { track: 'bg-purple-200 dark:bg-purple-950', partial: 'bg-purple-400 dark:bg-purple-700', complete: 'bg-gradient-to-r from-purple-700 via-purple-800 to-violet-900 dark:from-purple-500 dark:via-purple-600 dark:to-violet-700' },
  lendaria: { track: 'bg-amber-200 dark:bg-amber-950', partial: 'bg-amber-400 dark:bg-amber-700', complete: 'bg-gradient-to-r from-amber-500 via-yellow-500 to-amber-600 dark:from-amber-400 dark:via-yellow-500 dark:to-amber-500' },
};

const categoryTextStyles: Record<AchievementCategory, string> = {
  facil: 'text-blue-700 dark:text-sky-300',
  media: 'text-slate-700 dark:text-slate-300',
  dificil: 'text-purple-900 dark:text-purple-200',
  lendaria: 'text-amber-950 dark:text-amber-200',
};

const achievementIcons: Record<AchievementIcon, LucideIcon> = {
  seedling: BookOpen,
  book: BookOpen,
  clock: Clock3,
  calendar: CalendarDays,
  fire: Flame,
  repeat: Repeat,
  medal: Medal,
  crown: GraduationCap,
  star: Star,
  bolt: Zap,
  shield: ShieldCheck,
  brain: Brain,
  coffee: Coffee,
  graduation: GraduationCap,
  pencil: PencilLine,
  check: CheckCircle2,
  rocket: Library,
  gem: Gem,
  infinity: InfinityIcon,
  mountain: Library,
  flag: Flag,
  hourglass: Hourglass,
  laptop: Laptop,
  gamepad: Puzzle,
  key: KeyRound,
  dumbbell: Dumbbell,
  lightbulb: Lightbulb,
  certificate: Award,
  folder: FolderOpen,
  chart: ChartColumn,
  target: Target,
  wand: PencilLine,
  pages: BookOpen,
  questions: ListChecks,
};

type AchievementFilter = 'todos' | AchievementCategory | 'desbloqueadas';
const filters: AchievementFilter[] = ['todos', 'desbloqueadas', 'facil', 'media', 'dificil', 'lendaria'];
const numberFormat = new Intl.NumberFormat('pt-BR');
const difficultyOrder: Record<AchievementCategory, number> = { lendaria: 0, dificil: 1, media: 2, facil: 3 };

function compareAchievementCategoryAndUnlockDate(a: AchievementProgress, b: AchievementProgress): number {
  const categoryDifference = difficultyOrder[a.definition.category] - difficultyOrder[b.definition.category];
  if (categoryDifference !== 0) return categoryDifference;

  const aUnlockDate = a.unlockedAt || a.calculatedUnlockDate || '';
  const bUnlockDate = b.unlockedAt || b.calculatedUnlockDate || '';
  return bUnlockDate.localeCompare(aUnlockDate) || a.definition.name.localeCompare(b.definition.name, 'pt-BR');
}

function formatUnlockDate(date?: string): string {
  if (!date) return '';
  const [year, month, day] = date.split('-');
  return `${day}/${month}/${year}`;
}

function formatProgress(achievement: AchievementProgress): string {
  const { target, metric } = achievement.definition;
  const value = achievement.progress;
  const formattedValue = numberFormat.format(value);
  const formattedTarget = numberFormat.format(target);

  switch (metric) {
    case 'studyMinutes': {
      const formatStudyTime = (minutes: number) => {
        const hours = Math.floor(minutes / 60);
        const remainingMinutes = minutes % 60;
        if (hours === 0) return `${numberFormat.format(minutes)}min`;
        if (remainingMinutes === 0) return `${numberFormat.format(hours)}h`;
        return `${numberFormat.format(hours)}h ${numberFormat.format(remainingMinutes)}min`;
      };
      return `${formatStudyTime(value)} / ${formatStudyTime(target)} de estudo`;
    }
    case 'studySessions':
      return `${formattedValue} / ${formattedTarget} sessões de estudo`;
    case 'studyDays':
      return `${formattedValue} / ${formattedTarget} dias de estudo`;
    case 'streak':
      return `${formattedValue} / ${formattedTarget} dias consecutivos`;
    case 'studySubjects':
      return `${formattedValue} / ${formattedTarget} matérias estudadas`;
    case 'reviewCount':
      return `${formattedValue} / ${formattedTarget} revisões concluídas`;
    case 'reviewDays':
      return `${formattedValue} / ${formattedTarget} dias com revisão concluída`;
    case 'pagesRead':
      return `${formattedValue} / ${formattedTarget} páginas lidas`;
    case 'questionsAnswered':
      return `${formattedValue} / ${formattedTarget} questões respondidas`;
  }
}

function AchievementCard({ achievement }: { achievement: AchievementProgress }) {
  const category = achievement.definition.category;
  const percentage = Math.min(100, Math.round((achievement.progress / achievement.definition.target) * 100));
  const Icon = achievementIcons[achievement.definition.icon];
  const progressStyles = categoryProgressStyles[category];
  const isUnlocked = achievement.unlocked;

  return (
    <article
      aria-label={`${achievement.definition.name}: ${isUnlocked ? 'desbloqueada' : 'bloqueada'}`}
      className={`relative overflow-hidden rounded-2xl border-2 p-5 text-gray-800 transition duration-200 dark:text-slate-100 ${isUnlocked
        ? `${categoryUnlockedBorderStyles[category]} bg-white shadow-md hover:-translate-y-0.5 hover:shadow-lg dark:bg-slate-800`
        : 'border-slate-300 bg-white text-slate-800 shadow-sm hover:border-slate-400 dark:border-slate-700 dark:bg-slate-900/70 dark:text-slate-100'
      }`}
    >
      <div className={`absolute inset-x-0 top-0 h-1 ${isUnlocked ? categoryAccentBarStyles[category] : 'bg-slate-300 dark:bg-slate-700'}`} aria-hidden="true" />
      <div className="flex items-start gap-4">
        <span className={`relative grid h-11 w-11 shrink-0 place-items-center rounded-xl border ${isUnlocked
          ? `${categoryIconStyles[category]} border-current/20`
          : `${categoryLockedIconStyles[category]} border-slate-300 dark:border-slate-600`
        }`} aria-hidden="true">
          {isUnlocked ? <Icon className="h-5 w-5" strokeWidth={1.8} /> : <LockKeyhole className="h-5 w-5" strokeWidth={1.8} />}
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <h3 className="text-base font-bold">{achievement.definition.name}</h3>
            <span className={`shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase ${isUnlocked ? categoryStyles[category] : 'border-slate-300 bg-slate-100 text-slate-500 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-400'}`}>{categoryLabels[category]}</span>
          </div>
          <p className={`mt-1 text-sm leading-5 ${isUnlocked ? 'text-slate-700 dark:text-slate-300' : 'text-slate-600 dark:text-slate-400'}`}>{achievement.definition.description}</p>
        </div>
      </div>

      <div className="mt-5">
        <div className="mb-1 flex justify-between gap-2 text-xs font-semibold text-slate-700 dark:text-slate-300">
          <span>{isUnlocked ? 'Conquistada' : 'Progresso'}</span>
          <span className="text-right">{formatProgress(achievement)}</span>
        </div>
        <div className={`h-2 overflow-hidden rounded-full ${progressStyles.track}`}>
          <div className={`h-full rounded-full transition-all duration-700 ${isUnlocked ? progressStyles.complete : progressStyles.partial}`} style={{ width: `${percentage}%` }} />
        </div>
      </div>

      <div className="mt-4 flex items-center justify-end border-t border-slate-200 pt-3 text-xs dark:border-slate-700">
        {isUnlocked ? (
          <time dateTime={achievement.unlockedAt} className={`inline-flex items-center gap-1.5 font-semibold ${categoryTextStyles[category]}`}>
            <CheckCircle2 aria-hidden="true" className="h-4 w-4" />
            Desbloqueada em {formatUnlockDate(achievement.unlockedAt)}
          </time>
        ) : (
          <span className="inline-flex items-center gap-1.5 font-semibold text-slate-500 dark:text-slate-400">
            <LockKeyhole aria-hidden="true" className="h-3.5 w-3.5" />
            Ainda bloqueada
          </span>
        )}
      </div>
    </article>
  );
}

export default function ConquistasPage() {
  const { studyRecords, reviewRecords, loading, isPlanDataLoaded } = useData();
  const [achievements, setAchievements] = useState<AchievementProgress[]>([]);
  const [activeFilter, setActiveFilter] = useState<AchievementFilter>('todos');

  useEffect(() => {
    if (loading || !isPlanDataLoaded) return;
    const currentProgress = calculateAchievementProgress(studyRecords, reviewRecords);
    setAchievements(mergeStoredAchievementUnlocks(currentProgress).achievements);
  }, [loading, isPlanDataLoaded, studyRecords, reviewRecords]);

  const filteredAchievements = useMemo(
    () => {
      if (activeFilter === 'todos') return achievements;
      if (activeFilter === 'desbloqueadas') return achievements.filter(achievement => achievement.unlocked);
      return achievements.filter(achievement => achievement.definition.category === activeFilter);
    },
    [achievements, activeFilter],
  );
  const lockedAchievements = useMemo(
    () => filteredAchievements
      .filter(achievement => !achievement.unlocked)
      .sort((a, b) => difficultyOrder[a.definition.category] - difficultyOrder[b.definition.category]),
    [filteredAchievements],
  );
  const unlockedAchievements = useMemo(
    () => filteredAchievements
      .filter(achievement => achievement.unlocked)
      .sort(compareAchievementCategoryAndUnlockDate),
    [filteredAchievements],
  );
  const unlockedCount = achievements.filter(achievement => achievement.unlocked).length;
  const overallProgress = achievements.length > 0 ? Math.round((unlockedCount / achievements.length) * 100) : 0;

  return (
    <section className="relative z-10 mx-auto max-w-6xl px-4 py-4 pb-16 md:px-0">
      <Link href="/conta" className="mb-4 inline-flex items-center gap-2 text-sm font-semibold text-blue-700 transition hover:text-blue-800 dark:text-blue-300 dark:hover:text-blue-200">
        <ArrowLeft aria-hidden="true" className="h-4 w-4" />
        Voltar para minha conta
      </Link>

      <div className="flex items-center gap-4 rounded-2xl border border-blue-100 bg-white p-5 text-gray-800 shadow-sm dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 md:p-6">
        <span className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-700 dark:bg-blue-950/50 dark:text-blue-300">
          <Trophy aria-hidden="true" className="h-6 w-6" strokeWidth={1.8} />
        </span>
        <div className="min-w-0 flex-1">
          <p className="mb-1 text-xs font-bold uppercase tracking-[0.14em] text-blue-700 dark:text-blue-300">Sua jornada de estudos</p>
          <h1 className="text-2xl font-bold text-gray-800 dark:text-slate-100 md:text-3xl">Conquistas</h1>
          <p className="mt-1 text-sm text-gray-600 dark:text-slate-300">Acompanhe seu avanço em sessões, páginas lidas e questões resolvidas.</p>
          <div className="mt-4 h-2 overflow-hidden rounded-full bg-blue-50 dark:bg-slate-700">
            <div className="h-full rounded-full bg-gradient-to-r from-blue-700 to-blue-900 transition-all duration-700 dark:from-blue-600 dark:to-blue-800" style={{ width: `${overallProgress}%` }} />
          </div>
        </div>
        <div className="hidden text-right sm:block">
          <p className="text-3xl font-black text-blue-600 dark:text-blue-300">{unlockedCount}</p>
          <p className="text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-slate-400">de {achievements.length} conquistas</p>
        </div>
      </div>

      <div className="mt-5 flex flex-wrap gap-2" role="tablist" aria-label="Filtrar conquistas">
        {filters.map(filter => {
          const label = filter === 'todos' ? 'Todas' : filter === 'desbloqueadas' ? 'Desbloqueadas' : categoryLabels[filter];
          return (
            <button
              key={filter}
              type="button"
              role="tab"
              aria-selected={activeFilter === filter}
              onClick={() => setActiveFilter(filter)}
              className={`rounded-full border px-4 py-2 text-sm font-semibold transition ${activeFilter === filter ? 'border-blue-600 bg-blue-600 text-white shadow-sm' : 'border-gray-200 bg-white text-gray-600 hover:border-blue-300 hover:text-blue-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:border-blue-700'}`}
            >
              {label}
            </button>
          );
        })}
      </div>

      <div className="mt-6 space-y-8">
        {lockedAchievements.length > 0 && (
          <section aria-labelledby="locked-achievements-heading">
            <div className="mb-3 flex items-center justify-between gap-3">
              <div>
                <h2 id="locked-achievements-heading" className="text-lg font-bold text-gray-800 dark:text-slate-100">Bloqueadas</h2>
                <p className="text-sm text-gray-500 dark:text-slate-400">Metas para continuar avançando.</p>
              </div>
              <span className="rounded-full bg-blue-50 px-3 py-1 text-sm font-bold text-blue-700 dark:bg-blue-950/50 dark:text-blue-300">{lockedAchievements.length}</span>
            </div>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
              {lockedAchievements.map(achievement => <AchievementCard key={achievement.definition.id} achievement={achievement} />)}
            </div>
          </section>
        )}

        {unlockedAchievements.length > 0 && (
          <section aria-labelledby="unlocked-achievements-heading">
            <div className="mb-3 flex items-center justify-between gap-3">
              <div>
                <h2 id="unlocked-achievements-heading" className="text-lg font-bold text-gray-800 dark:text-slate-100">Desbloqueadas</h2>
                <p className="text-sm text-gray-500 dark:text-slate-400">Marcos que você já conquistou.</p>
              </div>
              <span className="rounded-full bg-blue-600 px-3 py-1 text-sm font-bold text-white dark:bg-blue-500">{unlockedAchievements.length}</span>
            </div>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
              {unlockedAchievements.map(achievement => <AchievementCard key={achievement.definition.id} achievement={achievement} />)}
            </div>
          </section>
        )}
      </div>
    </section>
  );
}
