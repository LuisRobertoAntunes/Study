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
};

const categoryLabels = {
  facil: 'Fácil',
  media: 'Média',
  dificil: 'Difícil',
  lendaria: 'Lendária',
};

interface AchievementUnlockToastProps {
  achievement: AchievementProgress;
  onClose: () => void;
}

export default function AchievementUnlockToast({ achievement, onClose }: AchievementUnlockToastProps) {
  const Icon = icons[achievement.definition.icon];

  return (
    <div className="fixed bottom-5 right-5 z-[70] w-[min(390px,calc(100vw-2rem))] animate-achievement-in" role="status" aria-live="polite">
      <div className="overflow-hidden rounded-xl border border-[#66c0f4]/70 bg-[#171d25] text-white shadow-[0_0_30px_rgba(102,192,244,0.3)]">
        <div className="flex items-center gap-3 border-b border-white/10 bg-gradient-to-r from-[#1b2838] to-[#243447] px-4 py-2">
          <FaTrophy className="text-[#66c0f4]" aria-hidden="true" />
          <span className="text-xs font-bold uppercase tracking-[0.18em] text-[#66c0f4]">Conquista desbloqueada</span>
          <button type="button" onClick={onClose} className="ml-auto text-lg leading-none text-slate-400 hover:text-white" aria-label="Fechar conquista">×</button>
        </div>
        <div className="flex items-center gap-4 px-4 py-5">
          <div className="pixel-icon flex h-16 w-16 shrink-0 items-center justify-center rounded-lg border-2 border-[#66c0f4] bg-[#1b2838] text-3xl text-white">
            <Icon aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <p className="truncate text-lg font-bold text-white">{achievement.definition.name}</p>
            <p className="mt-1 text-sm leading-5 text-slate-300">{achievement.definition.description}</p>
            <span className="mt-2 inline-block rounded-full bg-[#66c0f4]/15 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-[#66c0f4]">
              {categoryLabels[achievement.definition.category]} • {achievement.definition.target} {achievement.definition.metric === 'studyMinutes' ? 'min' : 'marco(s)'}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
