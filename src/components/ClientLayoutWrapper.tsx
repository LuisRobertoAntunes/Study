'use client';

import React, { useEffect, useState } from 'react';
import FloatingStopwatchButton from './FloatingStopwatchButton';
import AppVersionFooter from './AppVersionFooter';
import AchievementUnlockToast from './AchievementUnlockToast';
import { Chart, ArcElement, Tooltip, Legend, CategoryScale, LinearScale, PointElement, LineElement, Title, BarElement } from 'chart.js';
import { useSession } from 'next-auth/react';
import { useRouter, usePathname } from 'next/navigation';
import { useData } from '../context/DataContext';
import { formatLocalDate } from '../lib/dateUtils';
import { notifyNative } from '../lib/notifications';
import {
  calculateAchievementProgress,
  mergeStoredAchievementUnlocks,
  playAchievementSound,
  type AchievementProgress,
} from '../lib/achievements';

Chart.register(ArcElement, Tooltip, Legend, CategoryScale, LinearScale, PointElement, LineElement, Title, BarElement);

export default function ClientLayoutWrapper({
  children,
}: {
  children: React.ReactNode;
}) {
  const { data: session, status } = useSession();
  const router = useRouter();
  const pathname = usePathname();
  const { studyRecords, reviewRecords, selectedDataFile, loading } = useData();
  const [achievementQueue, setAchievementQueue] = useState<AchievementProgress[]>([]);

  useEffect(() => {
    // Define public paths that don't require authentication
    const publicPaths = ['/login', '/register', '/auth/callback', '/auth/desktop-callback'];

    // If not loading and not authenticated, and not on a public path, redirect to login
    if (status === 'unauthenticated' && !publicPaths.includes(pathname)) {
      router.push('/login');
    }
    // If authenticated and on a login/register page, redirect to dashboard
    if (status === 'authenticated' && publicPaths.includes(pathname)) {
      router.push('/dashboard');
    }
  }, [status, router, pathname]); // Re-run when status, router, or pathname changes

  useEffect(() => {
    if (status !== 'authenticated' || typeof window === 'undefined' || !selectedDataFile) return;

    const today = formatLocalDate();
    const pendingReviews = reviewRecords.filter(review => !review.completedDate && !review.ignored);
    const scheduledCount = pendingReviews.filter(review => review.scheduledDate === today).length;
    const overdueCount = pendingReviews.filter(review => review.scheduledDate < today).length;
    const planKey = encodeURIComponent(selectedDataFile);

    if (scheduledCount > 0) {
      const key = `studyNotificationScheduledReviews:${planKey}:${today}`;
      if (!window.localStorage.getItem(key)) {
        const sent = notifyNative(
          'scheduledReviews',
          'Revisões previstas',
          `${scheduledCount} revisão(ões) prevista(s) para hoje.`,
        );
        if (sent) window.localStorage.setItem(key, '1');
      }
    }

    if (overdueCount > 0) {
      const key = `studyNotificationOverdueReviews:${planKey}:${today}`;
      if (!window.localStorage.getItem(key)) {
        const sent = notifyNative(
          'overdueReviews',
          'Revisões atrasadas',
          `${overdueCount} revisão(ões) aguardando conclusão.`,
        );
        if (sent) window.localStorage.setItem(key, '1');
      }
    }
  }, [status, reviewRecords, selectedDataFile]);

  useEffect(() => {
    if (status !== 'authenticated' || loading || typeof window === 'undefined') return;

    const progress = calculateAchievementProgress(studyRecords, reviewRecords);
    const result = mergeStoredAchievementUnlocks(progress);
    if (result.newlyUnlocked.length > 0) {
      setAchievementQueue(previous => [...previous, ...result.newlyUnlocked]);
    }
  }, [status, loading, studyRecords, reviewRecords]);

  useEffect(() => {
    if (achievementQueue.length === 0) return;

    const achievement = achievementQueue[0];
    playAchievementSound();
    notifyNative(
      'achievements',
      `Conquista desbloqueada: ${achievement.definition.name}`,
      achievement.definition.description,
    );

    const timer = window.setTimeout(() => {
      setAchievementQueue(previous => previous.slice(1));
    }, 6500);

    return () => window.clearTimeout(timer);
  }, [achievementQueue]);

  if (status === 'loading') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-100 dark:bg-gray-900">
        <p className="text-gray-800 dark:text-gray-100">Carregando...</p>
      </div>
    );
  }

  // Only render children if authenticated or on a public path
  if (status === 'authenticated' || ['/login', '/register', '/auth/callback', '/auth/desktop-callback'].includes(pathname)) {
    return (
      <>
        {children}
        <FloatingStopwatchButton isVisible={pathname !== '/login'} />
        <AppVersionFooter />
        {achievementQueue[0] && (
          <AchievementUnlockToast
            achievement={achievementQueue[0]}
            onClose={() => setAchievementQueue(previous => previous.slice(1))}
          />
        )}
      </>
    );
  }

  // Fallback for unauthenticated users on protected routes (should be redirected by useEffect)
  return null;
}
