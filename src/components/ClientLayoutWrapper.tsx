'use client';

import React, { useEffect, useRef, useState } from 'react';
import FloatingStopwatchButton from './FloatingStopwatchButton';
import AppVersionFooter from './AppVersionFooter';
import AchievementUnlockToast from './AchievementUnlockToast';
import ReviewNotificationToast from './ReviewNotificationToast';
import CategoryNotificationToast from './CategoryNotificationToast';
import CycleCompletionToast from './CycleCompletionToast';
import { Chart, ArcElement, Tooltip, Legend, CategoryScale, LinearScale, PointElement, LineElement, Title, BarElement } from 'chart.js';
import { useSession } from 'next-auth/react';
import { useRouter, usePathname } from 'next/navigation';
import { useData } from '../context/DataContext';
import { formatLocalDate } from '../lib/dateUtils';
import {
  getNotificationSchedule,
  getNotificationTime,
  isNotificationEnabled,
  playNotificationSound,
  NOTIFICATION_PREFERENCES_CHANGED_EVENT,
  NOTIFICATION_TOAST_EVENT,
  type NotificationToastMessage,
  type NotificationCategory,
} from '../lib/notifications';
import {
  calculateAchievementProgress,
  mergeStoredAchievementUnlocks,
  playAchievementSound,
  type AchievementProgress,
} from '../lib/achievements';

Chart.register(ArcElement, Tooltip, Legend, CategoryScale, LinearScale, PointElement, LineElement, Title, BarElement);

type AppToast =
  | { id: string; kind: 'achievement'; category: 'achievements'; achievement: AchievementProgress }
  | { id: string; kind: 'cycleCompletion'; category: 'achievements'; title: string; body: string }
  | { id: string; kind: 'review'; category: 'scheduledReviews' | 'overdueReviews'; title: string; body: string }
  | { id: string; kind: 'category'; category: NotificationCategory; title: string; body: string };

function toastPriority(toast: AppToast): number {
  if (toast.kind === 'achievement') return 0;
  if (toast.kind === 'cycleCompletion') return 1;
  if (toast.kind === 'review' && toast.category === 'overdueReviews') return 2;
  if (toast.kind === 'review' && toast.category === 'scheduledReviews') return 3;
  return 4;
}

function enqueueToasts(queue: AppToast[], additions: AppToast[]): AppToast[] {
  return [...queue, ...additions]
    .map((toast, insertionOrder) => ({ toast, insertionOrder }))
    .sort((a, b) => toastPriority(a.toast) - toastPriority(b.toast) || a.insertionOrder - b.insertionOrder)
    .map(({ toast }) => toast);
}

export default function ClientLayoutWrapper({
  children,
}: {
  children: React.ReactNode;
}) {
  const { status } = useSession();
  const router = useRouter();
  const pathname = usePathname();
  const { studyRecords, reviewRecords, selectedDataFile, loading, isPlanDataLoaded } = useData();
  const [toastQueue, setToastQueue] = useState<AppToast[]>([]);
  const [preferencesRevision, setPreferencesRevision] = useState(0);
  const soundedToastIds = useRef(new Set<string>());
  const activeToast = toastQueue[0];

  useEffect(() => {
    const handlePreferencesChanged = () => {
      setPreferencesRevision(revision => revision + 1);
      setToastQueue(queue => queue.filter(toast => isNotificationEnabled(toast.category)));
    };
    window.addEventListener(NOTIFICATION_PREFERENCES_CHANGED_EVENT, handlePreferencesChanged);
    return () => window.removeEventListener(NOTIFICATION_PREFERENCES_CHANGED_EVENT, handlePreferencesChanged);
  }, []);

  useEffect(() => {
    const handleToastEvent = (event: Event) => {
      const message = (event as CustomEvent<NotificationToastMessage>).detail;
      if (!message || !isNotificationEnabled(message.category)) return;

      const id = `${message.category}:${Date.now()}:${Math.random()}`;
      if (message.variant === 'cycleCompletion') {
        setToastQueue(previous => enqueueToasts(previous, [{
          id,
          kind: 'cycleCompletion',
          category: 'achievements',
          title: message.title,
          body: message.body,
        }]));
      } else {
        setToastQueue(previous => enqueueToasts(previous, [{
          id,
          kind: 'category',
          category: message.category,
          title: message.title,
          body: message.body,
        }]));
      }
    };
    window.addEventListener(NOTIFICATION_TOAST_EVENT, handleToastEvent);
    return () => window.removeEventListener(NOTIFICATION_TOAST_EVENT, handleToastEvent);
  }, []);

  useEffect(() => {
    const publicPaths = ['/login', '/register', '/auth/callback', '/auth/desktop-callback'];
    if (status === 'unauthenticated' && !publicPaths.includes(pathname)) router.push('/login');
    if (status === 'authenticated' && publicPaths.includes(pathname)) router.push('/dashboard');
  }, [status, router, pathname]);

  useEffect(() => {
    if (status !== 'authenticated' || typeof window === 'undefined' || !selectedDataFile) return;

    const checkScheduledReviewToasts = () => {
      const today = formatLocalDate();
      const currentTime = getNotificationTime(new Date());
      const dueTimes = getNotificationSchedule().filter(time => time <= currentTime);
      if (dueTimes.length === 0) return;

      const pendingReviews = reviewRecords.filter(review => !review.completedDate && !review.ignored);
      const scheduledCount = pendingReviews.filter(review => review.scheduledDate === today).length;
      const overdueCount = pendingReviews.filter(review => review.scheduledDate < today).length;
      const planKey = encodeURIComponent(selectedDataFile);
      const pendingToasts: AppToast[] = [];

      const queueCategoryForDueTimes = (
        category: Extract<NotificationCategory, 'scheduledReviews' | 'overdueReviews'>,
        count: number,
        title: string,
        body: (time: string) => string,
      ) => {
        if (count === 0 || !isNotificationEnabled(category)) return;

        for (const time of dueTimes) {
          const id = `studyToast:${category}:${planKey}:${today}:${time}`;
          if (window.localStorage.getItem(id)) continue;
          pendingToasts.push({ id, kind: 'review', category, title, body: body(time) });
          window.localStorage.setItem(id, '1');
        }
      };

      queueCategoryForDueTimes(
        'scheduledReviews',
        scheduledCount,
        'Revisões previstas',
        () => `${scheduledCount} revisão(ões) prevista(s) para hoje.`,
      );
      queueCategoryForDueTimes(
        'overdueReviews',
        overdueCount,
        'Revisões atrasadas',
        () => `${overdueCount} revisão(ões) aguardando conclusão.`,
      );

      if (pendingToasts.length > 0) setToastQueue(previous => enqueueToasts(previous, pendingToasts));
    };

    checkScheduledReviewToasts();
    const interval = window.setInterval(checkScheduledReviewToasts, 15_000);
    return () => window.clearInterval(interval);
  }, [status, reviewRecords, selectedDataFile, preferencesRevision]);

  useEffect(() => {
    if (status !== 'authenticated' || loading || !isPlanDataLoaded || !selectedDataFile || typeof window === 'undefined') return;
    const progress = calculateAchievementProgress(studyRecords, reviewRecords);
    const result = mergeStoredAchievementUnlocks(progress);
    if (result.newlyUnlocked.length > 0 && isNotificationEnabled('achievements')) {
      const newToasts: AppToast[] = result.newlyUnlocked.map(achievement => ({
        id: `achievement:${achievement.definition.id}:${achievement.unlockedAt || Date.now()}`,
        kind: 'achievement',
        category: 'achievements',
        achievement,
      }));
      setToastQueue(previous => enqueueToasts(previous, newToasts));
    }
  }, [status, loading, isPlanDataLoaded, selectedDataFile, studyRecords, reviewRecords, preferencesRevision]);

  useEffect(() => {
    if (!activeToast) return;

    if (!soundedToastIds.current.has(activeToast.id) && isNotificationEnabled(activeToast.category)) {
      if (activeToast.kind === 'achievement') {
        playAchievementSound();
      } else if (activeToast.kind === 'review') {
        playNotificationSound(activeToast.category);
      } else if (activeToast.kind === 'category' && activeToast.category !== 'achievements') {
        playNotificationSound(activeToast.category);
      }
      soundedToastIds.current.add(activeToast.id);
    }

    const timeout = 12_000;
    const timer = window.setTimeout(() => {
      setToastQueue(previous => previous.slice(1));
    }, timeout);
    return () => window.clearTimeout(timer);
  }, [activeToast]);

  if (status === 'loading') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-100 dark:bg-gray-900">
        <p className="text-gray-800 dark:text-gray-100">Carregando...</p>
      </div>
    );
  }

  if (status === 'authenticated' || ['/login', '/register', '/auth/callback', '/auth/desktop-callback'].includes(pathname)) {
    return (
      <>
        {children}
        <FloatingStopwatchButton isVisible={pathname !== '/login'} />
        <AppVersionFooter />
        {activeToast?.kind === 'achievement' && isNotificationEnabled('achievements') && (
          <AchievementUnlockToast
            achievement={activeToast.achievement}
            onClose={() => setToastQueue(previous => previous.slice(1))}
            onNavigate={() => { setToastQueue(previous => previous.slice(1)); router.push('/conquistas'); }}
          />
        )}
        {activeToast?.kind === 'cycleCompletion' && isNotificationEnabled('achievements') && (
          <CycleCompletionToast
            title={activeToast.title}
            body={activeToast.body}
            onClose={() => setToastQueue(previous => previous.slice(1))}
            onNavigate={() => { setToastQueue(previous => previous.slice(1)); router.push('/planejamento'); }}
          />
        )}
        {activeToast?.kind === 'review' && isNotificationEnabled(activeToast.category) && (
          <ReviewNotificationToast
            category={activeToast.category}
            title={activeToast.title}
            body={activeToast.body}
            onClose={() => setToastQueue(previous => previous.slice(1))}
            onNavigate={() => {
              const tab = activeToast.category === 'overdueReviews' ? 'overdue' : 'scheduled';
              setToastQueue(previous => previous.slice(1));
              router.push(`/revisoes?tab=${tab}`);
            }}
          />
        )}
        {activeToast?.kind === 'category' && isNotificationEnabled(activeToast.category) && (
          <CategoryNotificationToast
            category={activeToast.category}
            title={activeToast.title}
            body={activeToast.body}
            onClose={() => setToastQueue(previous => previous.slice(1))}
            onNavigate={() => {
              setToastQueue(previous => previous.slice(1));
              router.push(activeToast.category === 'pomodoro' ? '/dashboard' : '/conquistas');
            }}
          />
        )}
      </>
    );
  }

  return null;
}
