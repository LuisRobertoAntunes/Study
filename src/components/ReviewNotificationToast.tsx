'use client';

import React from 'react';
import { FaCalendarAlt, FaExclamationCircle } from 'react-icons/fa';
import type { NotificationCategory } from '../lib/notifications';

interface ReviewNotificationToastProps {
  category: Extract<NotificationCategory, 'scheduledReviews' | 'overdueReviews'>;
  title: string;
  body: string;
  onClose: () => void;
  onNavigate: () => void;
}

export default function ReviewNotificationToast({ category, title, body, onClose, onNavigate }: ReviewNotificationToastProps) {
  const isOverdue = category === 'overdueReviews';
  const Icon = isOverdue ? FaExclamationCircle : FaCalendarAlt;
  const heading = isOverdue ? 'Revisão atrasada' : 'Revisão prevista';
  const subheading = isOverdue ? 'Revisão pendente' : 'Revisão programada';
  const colors = isOverdue
    ? { frame: 'border-rose-300/80 border-b-rose-500', header: 'from-rose-950 to-slate-800', accent: 'text-rose-300', icon: 'border-rose-300 bg-rose-950/70 text-rose-100', badge: 'bg-rose-300/15 text-rose-300' }
    : { frame: 'border-indigo-300/80 border-b-indigo-500', header: 'from-indigo-950 to-slate-800', accent: 'text-indigo-300', icon: 'border-indigo-300 bg-indigo-950/70 text-indigo-100', badge: 'bg-indigo-300/15 text-indigo-300' };

  return (
    <div
      className="fixed bottom-4 right-4 z-[70] w-[min(398px,calc(100vw-2rem))] animate-achievement-in cursor-pointer"
      role="button"
      tabIndex={0}
      aria-label={`Abrir ${heading.toLowerCase()} na aba de revisões`}
      onClick={onNavigate}
      onKeyDown={event => { if (event.key === 'Enter' || event.key === ' ') onNavigate(); }}
    >
      <div className={`overflow-hidden rounded-lg border border-b-4 bg-[#171d25] text-white shadow-[0_4px_18px_rgba(0,0,0,0.35)] ${colors.frame}`} role="status" aria-live="polite">
        <div className={`flex items-center gap-3 border-b border-white/10 bg-gradient-to-r px-3 py-1.5 ${colors.header}`}>
          <Icon className={colors.accent} aria-hidden="true" />
          <span className={`text-[11px] font-bold uppercase tracking-[0.16em] ${colors.accent}`}>{heading}</span>
          <button type="button" onClick={event => { event.stopPropagation(); onClose(); }} onKeyDown={event => event.stopPropagation()} className="ml-auto -my-1 -mr-1 inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-2xl leading-none text-slate-400 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-white" aria-label="Fechar aviso de revisão">×</button>
        </div>
        <div className="flex items-center gap-3 px-4 py-3">
          <div className={`pixel-icon flex h-14 w-14 shrink-0 items-center justify-center rounded-lg border-2 text-2xl ${colors.icon}`}>
            <Icon aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <p className="truncate text-base font-bold text-white">{title}</p>
            <p className="mt-0.5 text-xs leading-4 text-slate-300">{body}</p>
            <span className={`mt-1.5 inline-block rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${colors.badge}`}>
              {subheading}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
