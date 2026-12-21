'use client';

import React from 'react';
import {
  FaBookOpen,
  FaBrain,
  FaBolt,
  FaBullseye,
  FaCertificate,
  FaCalendarAlt,
  FaChartBar,
  FaCheck,
  FaCoffee,
  FaCrown,
  FaDumbbell,
  FaFire,
  FaFlag,
  FaFolder,
  FaGamepad,
  FaGem,
  FaGraduationCap,
  FaHourglass,
  FaInfinity,
  FaKey,
  FaLaptop,
  FaLightbulb,
  FaMedal,
  FaMagic,
  FaMountain,
  FaPencilAlt,
  FaRedo,
  FaRocket,
  FaSeedling,
  FaShieldAlt,
  FaStar,
  FaClock,
  FaTrophy,
} from 'react-icons/fa';
import type { AchievementProgress } from '../lib/achievements';

const icons = {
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
  pages: FaBookOpen,
  questions: FaCheck,
};

const categoryLabels = {
  facil: 'Fácil',
  media: 'Média',
  dificil: 'Difícil',
  lendaria: 'Lendária',
};

const categoryToastStyles = {
  facil: {
    frame: 'border-sky-300/70 border-b-sky-400',
    header: 'from-sky-950 to-slate-800',
    accent: 'text-sky-300',
    icon: 'border-sky-300 bg-sky-950/70 text-sky-100',
    badge: 'bg-sky-300/15 text-sky-300',
  },
  media: {
    frame: 'border-slate-300/70 border-b-slate-400',
    header: 'from-slate-700 to-slate-900',
    accent: 'text-slate-200',
    icon: 'border-slate-300 bg-slate-700 text-slate-100',
    badge: 'bg-slate-300/15 text-slate-200',
  },
  dificil: {
    frame: 'border-purple-400/80 border-b-purple-500',
    header: 'from-purple-950 to-slate-800',
    accent: 'text-purple-300',
    icon: 'border-purple-400 bg-purple-950/70 text-purple-100',
    badge: 'bg-purple-300/15 text-purple-300',
  },
  lendaria: {
    frame: 'animate-legendary-glow legendary-radiance border-amber-300 border-b-amber-400',
    header: 'from-amber-950 via-yellow-950 to-slate-800',
    accent: 'text-amber-200',
    icon: 'animate-legendary-icon border-amber-200 bg-amber-900/90 text-amber-50 shadow-[0_0_18px_rgba(251,191,36,0.55)]',
    badge: 'bg-amber-300/25 text-amber-100 shadow-[0_0_12px_rgba(251,191,36,0.25)]',
  },
} as const;

const numberFormat = new Intl.NumberFormat('pt-BR');

function formatAchievementProgress(achievement: AchievementProgress): string {
  const { metric, target } = achievement.definition;
  const value = Math.min(achievement.progress, target);
  const current = numberFormat.format(value);
  const goal = numberFormat.format(target);

  switch (metric) {
    case 'studyMinutes': {
      const formatTime = (minutes: number) => {
        const hours = Math.floor(minutes / 60);
        const remainingMinutes = minutes % 60;
        if (hours === 0) return `${numberFormat.format(minutes)} min`;
        if (remainingMinutes === 0) return `${numberFormat.format(hours)} h`;
        return `${numberFormat.format(hours)} h ${numberFormat.format(remainingMinutes)} min`;
      };
      return `${formatTime(value)} / ${formatTime(target)} de estudo`;
    }
    case 'studySessions': return `${current}/${goal} sessões de estudo`;
    case 'studyDays': return `${current}/${goal} dias de estudo`;
    case 'streak': return `${current}/${goal} dias consecutivos`;
    case 'studySubjects': return `${current}/${goal} matérias estudadas`;
    case 'reviewCount': return `${current}/${goal} revisões concluídas`;
    case 'reviewDays': return `${current}/${goal} dias com revisão concluída`;
    case 'pagesRead': return `${current}/${goal} páginas lidas`;
    case 'questionsAnswered': return `${current}/${goal} questões respondidas`;
  }
}

interface AchievementUnlockToastProps {
  achievement: AchievementProgress;
  onClose: () => void;
  onNavigate: () => void;
}

export default function AchievementUnlockToast({ achievement, onClose, onNavigate }: AchievementUnlockToastProps) {
  const Icon = icons[achievement.definition.icon];
  const categoryStyles = categoryToastStyles[achievement.definition.category];

  return (
    <div
      className="fixed bottom-4 right-4 z-[70] w-[min(398px,calc(100vw-2rem))] animate-achievement-in cursor-pointer"
      role="button"
      tabIndex={0}
      aria-label="Abrir a aba de conquistas"
      onClick={onNavigate}
      onKeyDown={event => { if (event.key === 'Enter' || event.key === ' ') onNavigate(); }}
    >
      <div className={`overflow-hidden rounded-lg border border-b-4 bg-[#171d25] text-white shadow-[0_4px_18px_rgba(0,0,0,0.35)] ${categoryStyles.frame}`}>
        <div className={`flex items-center gap-3 border-b border-white/10 bg-gradient-to-r px-3 py-1.5 ${categoryStyles.header}`}>
          <FaTrophy className={categoryStyles.accent} aria-hidden="true" />
          <span className={`text-[11px] font-bold uppercase tracking-[0.16em] ${categoryStyles.accent}`}>Conquista desbloqueada</span>
          <button type="button" onClick={event => { event.stopPropagation(); onClose(); }} onKeyDown={event => event.stopPropagation()} className="ml-auto -my-1 -mr-1 inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-2xl leading-none text-slate-400 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-white" aria-label="Fechar conquista">×</button>
        </div>
        <div className="flex items-center gap-3 px-4 py-3">
          <div className={`pixel-icon flex h-14 w-14 shrink-0 items-center justify-center rounded-lg border-2 text-2xl ${categoryStyles.icon}`}>
            <Icon aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <p className="truncate text-base font-bold text-white">{achievement.definition.name}</p>
            <p className="mt-0.5 text-xs leading-4 text-slate-300">{achievement.definition.description}</p>
            <span className={`mt-1.5 inline-block rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${categoryStyles.badge}`}>
              {categoryLabels[achievement.definition.category]} • {formatAchievementProgress(achievement)}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
