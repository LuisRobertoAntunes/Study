'use client';

import React from 'react';
import { FaCalendarAlt, FaExclamationCircle, FaTimes } from 'react-icons/fa';
import type { NotificationCategory } from '../lib/notifications';

interface ReviewNotificationToastProps {
  category: Extract<NotificationCategory, 'scheduledReviews' | 'overdueReviews'>;
  title: string;
  body: string;
  onClose: () => void;
}

export default function ReviewNotificationToast({ category, title, body, onClose }: ReviewNotificationToastProps) {
  const isOverdue = category === 'overdueReviews';
  const Icon = isOverdue ? FaExclamationCircle : FaCalendarAlt;

  return (
    <div
      className={`fixed bottom-4 left-4 z-[69] w-[min(360px,calc(100vw-2rem))] rounded-xl border-l-4 bg-white p-4 text-gray-800 shadow-xl dark:bg-slate-800 dark:text-slate-100 ${isOverdue ? 'border-l-rose-500' : 'border-l-cyan-500'}`}
      role="status"
      aria-live="polite"
    >
      <div className="flex items-start gap-3">
        <span className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${isOverdue ? 'bg-rose-100 text-rose-600 dark:bg-rose-950 dark:text-rose-300' : 'bg-cyan-100 text-cyan-700 dark:bg-cyan-950 dark:text-cyan-300'}`}>
          <Icon aria-hidden="true" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-xs font-bold uppercase tracking-wide text-gray-500 dark:text-slate-400">Lembrete de revisão</p>
          <p className="mt-0.5 font-bold">{title}</p>
          <p className="mt-1 text-sm leading-5 text-gray-600 dark:text-slate-300">{body}</p>
        </div>
        <button type="button" onClick={onClose} aria-label="Fechar lembrete de revisão" className="rounded p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-700 dark:hover:bg-slate-700 dark:hover:text-slate-100">
          <FaTimes aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
