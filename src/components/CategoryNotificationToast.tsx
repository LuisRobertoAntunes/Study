'use client';

import React from 'react';
import { FaCalendarAlt, FaExclamationCircle, FaHourglassHalf, FaTrophy, FaTimes } from 'react-icons/fa';
import type { IconType } from 'react-icons';
import type { NotificationCategory } from '../lib/notifications';

interface CategoryNotificationToastProps {
  category: NotificationCategory;
  title: string;
  body: string;
  onClose: () => void;
  onNavigate: () => void;
}

const categoryPresentation: Record<NotificationCategory, { label: string; frame: string; header: string; accent: string; icon: string; Icon: IconType }> = {
  achievements: {
    label: 'Conquista',
    frame: 'border-amber-300/80 border-b-amber-400',
    header: 'from-amber-950 to-slate-800',
    accent: 'text-amber-300',
    icon: 'border-amber-300 bg-amber-950/70 text-amber-100',
    Icon: FaTrophy,
  },
  scheduledReviews: {
    label: 'Revisão prevista',
    frame: 'border-indigo-300/80 border-b-indigo-500',
    header: 'from-indigo-950 to-slate-800',
    accent: 'text-indigo-300',
    icon: 'border-indigo-300 bg-indigo-950/70 text-indigo-100',
    Icon: FaCalendarAlt,
  },
  overdueReviews: {
    label: 'Revisão atrasada',
    frame: 'border-rose-300/80 border-b-rose-500',
    header: 'from-rose-950 to-slate-800',
    accent: 'text-rose-300',
    icon: 'border-rose-300 bg-rose-950/70 text-rose-100',
    Icon: FaExclamationCircle,
  },
  pomodoro: {
    label: 'Sessão de foco',
    frame: 'border-sky-300/80 border-b-sky-500',
    header: 'from-sky-950 to-slate-800',
    accent: 'text-sky-300',
    icon: 'border-sky-300 bg-sky-950/70 text-sky-100',
    Icon: FaHourglassHalf,
  },
};

export default function CategoryNotificationToast({ category, title, body, onClose, onNavigate }: CategoryNotificationToastProps) {
  const presentation = categoryPresentation[category];
  const Icon = presentation.Icon;

  return (
    <div
      className="fixed bottom-4 right-4 z-[70] w-[min(398px,calc(100vw-2rem))] animate-achievement-in cursor-pointer"
      role="button"
      tabIndex={0}
      aria-label={`Abrir seção: ${presentation.label}`}
      onClick={onNavigate}
      onKeyDown={event => { if (event.key === 'Enter' || event.key === ' ') onNavigate(); }}
    >
      <div className={`overflow-hidden rounded-lg border border-b-4 bg-[#171d25] text-white shadow-[0_4px_18px_rgba(0,0,0,0.35)] ${presentation.frame}`} role="status" aria-live="polite">
        <div className={`flex items-center gap-3 border-b border-white/10 bg-gradient-to-r px-3 py-1.5 ${presentation.header}`}>
          <Icon className={presentation.accent} aria-hidden="true" />
          <span className={`text-[11px] font-bold uppercase tracking-[0.16em] ${presentation.accent}`}>{presentation.label}</span>
          <button type="button" onClick={event => { event.stopPropagation(); onClose(); }} onKeyDown={event => event.stopPropagation()} className="ml-auto -my-1 -mr-1 inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-2xl leading-none text-slate-400 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-white" aria-label="Fechar notificação">×</button>
        </div>
        <div className="flex items-center gap-3 px-4 py-3">
          <div className={`pixel-icon flex h-14 w-14 shrink-0 items-center justify-center rounded-lg border-2 text-2xl ${presentation.icon}`}>
            <Icon aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <p className="truncate text-base font-bold text-white">{title}</p>
            <p className="mt-0.5 text-xs leading-4 text-slate-300">{body}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
