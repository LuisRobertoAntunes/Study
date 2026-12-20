'use client';

import React, { useEffect, useState } from 'react';
import FloatingStopwatchButton from './FloatingStopwatchButton';
import AppVersionFooter from './AppVersionFooter';
import AchievementUnlockToast from './AchievementUnlockToast';
import ReviewNotificationToast from './ReviewNotificationToast';
import { Chart, ArcElement, Tooltip, Legend, CategoryScale, LinearScale, PointElement, LineElement, Title, BarElement } from 'chart.js';
import { useSession } from 'next-auth/react';
import { useRouter, usePathname } from 'next/navigation';
import { useData } from '../context/DataContext';
import { formatLocalDate } from '../lib/dateUtils';
import {
  isNotificationEnabled,
  NOTIFICATION_PREFERENCES_CHANGED_EVENT,
  notifyNative,
  type NotificationCategory,
} from '../lib/notifications';
import {
  calculateAchievementProgress,
  mergeStoredAchievementUnlocks,
  playAchievementSound,
  type AchievementProgress,
} from '../lib/achievements';

Chart.register(ArcElement, Tooltip, Legend, CategoryScale, LinearScale, PointElement, LineElement, Title, BarElement);

type ReviewToast = {
  id: string;
  category: Extract<NotificationCategory, 'scheduledReviews' | 'overdueReviews'>;
  title: string;
  body: string;
};

export default function ClientLayoutWrapper({
  children,
}: {
  children: React.ReactNode;
}) {
  const { status } = useSession();
  const router = useRouter();
  const pathname = usePathname();
  const { studyRecords, reviewRecords, selectedDataFile, loading } = useData();
  const [achievementQueue, setAchievementQueue] = useState<AchievementProgress[]>([]);
  const [reviewToastQueue, setReviewToastQueue] = useState<ReviewToast[]>([]);
  const [preferencesRevision, setPreferencesRevision] = useState(0);

  useEffect(() => {
    const handlePreferencesChanged = () => {
      setPreferencesRevision(revision => revision + 1);
      if (!isNotificationEnabled('achievements')) setAchievementQueue([]);
      setReviewToastQueue(queue => queue.filter(toast => isNotificationEnabled(toast.category)));
    };
    window.addEventListener(NOTIFICATION_PREFERENCES_CHANGED_EVENT, handlePreferencesChanged);
    return () => window.removeEventListener(NOTIFICATION_PREFERENCES_CHANGED_EVENT, handlePreferencesChanged);
  }, []);

  useEffect(() => {
    const publicPaths = ['/login', '/register', '/auth/callback', '/auth/desktop-callback'];

    if (status === 'unauthenticated' && !publicPaths.includes(pathname)) {
      router.push('/login');
    }
    if (status === 'authenticated' && publicPaths.includes(pathname)) {
      router.push('/dashboard');
    }
  }, [status, router, pathname]);

  useEffect(() => {
    if (status !== 'authenticated' || typeof window === 'undefined' || !selectedDataFile) return;

    const today = formatLocalDate();
    const pendingReviews = reviewRecords.filter(review => !review.completedDate && !review.ignored);
    const scheduledCount = pendingReviews.filter(review => review.scheduledDate === today).length;
    const overdueCount = pendingReviews.filter(review => review.scheduledDate < today).length;
    const planKey = encodeURIComponent(selectedDataFile);
    const pendingToasts: ReviewToast[] = [];

    if (scheduledCount > 0 && isNotificationEnabled('scheduledReviews')) {
      const key = `studyNotificationScheduledReviews:${planKey}:${today}`;
      if (!window.localStorage.getItem(key)) {
        const title = 'Revisões previstas';
        const body = `${scheduledCount} revisão(ões) prevista(s) para hoje.`;
        notifyNative('scheduledReviews', title, body);
        pendingToasts.push({ id: key, category: 'scheduledReviews', title, body });
        window.localStorage.setItem(key, '1');
      }
    }

    if (overdueCount > 0 && isNotificationEnabled('overdueReviews')) {
      const key = `studyNotificationOverdueReviews:${planKey}:${today}`;
      if (!window.localStorage.getItem(key)) {
        const title = 'Revisões atrasadas';
        const body = `${overdueCount} revisão(ões) aguardando conclusão.`;
        notifyNative('overdueReviews', title, body);
        pendingToasts.push({ id: key, category: 'overdueReviews', title, body });
        window.localStorage.setItem(key, '1');
      }
    }

    if (pendingToasts.length > 0) {
      setReviewToastQueue(previous => [...previous, ...pendingToasts]);
    }
  }, [status, reviewRecords, selectedDataFile, preferencesRevision]);

  useEffect(() => {
    if (status !== 'authenticated' || loading || typeof window === 'undefined') return;

    const progress = calculateAchievementProgress(studyRecords, reviewRecords);
    const result = mergeStoredAchievementUnlocks(progress);
    if (result.newlyUnlocked.length > 0 && isNotificationEnabled('achievements')) {
      setAchievementQueue(previous => [...previous, ...result.newlyUnlocked]);
    }
  }, [status, loading, studyRecords, reviewRecords, preferencesRevision]);

  useEffect(() => {
    if (achievementQueue.length === 0) return;

    const achievement = achievementQueue[0];
    if (isNotificationEnabled('achievements')) {
      playAchievementSound();
      notifyNative(
        'achievements',
        `Conquista desbloqueada: ${achievement.definition.name}`,
        achievement.definition.description,
      );
    }

    const timer = window.setTimeout(() => {
      setAchievementQueue(previous => previous.slice(1));
    }, 6500);

    return () => window.clearTimeout(timer);
  }, [achievementQueue, preferencesRevision]);

  useEffect(() => {
    if (reviewToastQueue.length === 0) return;
    const timer = window.setTimeout(() => {
      setReviewToastQueue(previous => previous.slice(1));
    }, 7000);
    return () => window.clearTimeout(timer);
  }, [reviewToastQueue]);

  if (status === 'loading') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-100 dark:bg-gray-900">
        <p className="text-gray-800 dark:text-gray-100">Carregando...</p>
      </div>
    );
  }

  if (status === 'authenticated' || ['/login', '/register', '/auth/callback', '/auth/desktop-callback'].includes(pathname)) {
    const activeReviewToast = reviewToastQueue[0];
    return (
      <>
        {children}
        <FloatingStopwatchButton isVisible={pathname !== '/login'} />
        <AppVersionFooter />
        {activeReviewToast && isNotificationEnabled(activeReviewToast.category) && (
          <ReviewNotificationToast
            category={activeReviewToast.category}
            title={activeReviewToast.title}
            body={activeReviewToast.body}
            onClose={() => setReviewToastQueue(previous => previous.slice(1))}
          />
        )}
        {achievementQueue[0] && isNotificationEnabled('achievements') && (
          <AchievementUnlockToast
            achievement={achievementQueue[0]}
            onClose={() => setAchievementQueue(previous => previous.slice(1))}
          />
        )}
      </>
    );
  }

  return null;
}
