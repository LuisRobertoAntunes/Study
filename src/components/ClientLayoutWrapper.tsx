'use client';

import React, { useEffect } from 'react';
import FloatingStopwatchButton from './FloatingStopwatchButton';
import AppVersionFooter from './AppVersionFooter';
import { Chart, ArcElement, Tooltip, Legend, CategoryScale, LinearScale, PointElement, LineElement, Title, BarElement } from 'chart.js';
import { useSession } from 'next-auth/react';
import { useRouter, usePathname } from 'next/navigation';
import { useData } from '../context/DataContext';
import { formatLocalDate } from '../lib/dateUtils';
import { getNotificationSchedule, getNotificationTime, notifyNative } from '../lib/notifications';

Chart.register(ArcElement, Tooltip, Legend, CategoryScale, LinearScale, PointElement, LineElement, Title, BarElement);

export default function ClientLayoutWrapper({
  children,
}: {
  children: React.ReactNode;
}) {
  const { data: session, status } = useSession();
  const router = useRouter();
  const pathname = usePathname();
  const { reviewRecords, selectedDataFile } = useData();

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
    function checkScheduledNotifications() {
      if (status !== 'authenticated' || typeof window === 'undefined' || !selectedDataFile) return;

      const currentTime = getNotificationTime();
      if (!getNotificationSchedule().includes(currentTime)) return;

      const today = formatLocalDate();
      const pendingReviews = reviewRecords.filter(review => !review.completedDate && !review.ignored);
      const scheduledCount = pendingReviews.filter(review => review.scheduledDate === today).length;
      const overdueCount = pendingReviews.filter(review => review.scheduledDate < today).length;
      const planKey = encodeURIComponent(selectedDataFile);
      const timeKey = encodeURIComponent(currentTime);

      // A revisão prevista vem primeiro; a atrasada é enviada logo depois.
      if (scheduledCount > 0) {
        const key = `studyNotificationScheduledReviews:${planKey}:${today}:${timeKey}`;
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
        const key = `studyNotificationOverdueReviews:${planKey}:${today}:${timeKey}`;
        if (!window.localStorage.getItem(key)) {
          const sent = notifyNative(
            'overdueReviews',
            'Revisões atrasadas',
            `${overdueCount} revisão(ões) aguardando conclusão.`,
          );
          if (sent) window.localStorage.setItem(key, '1');
        }
      }
    }

    checkScheduledNotifications();
    const interval = window.setInterval(checkScheduledNotifications, 30_000);
    return () => window.clearInterval(interval);
  }, [status, reviewRecords, selectedDataFile]);

  if (status === 'loading') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-100 dark:bg-gray-900">
        <p className="text-gray-700 dark:text-gray-100">Carregando...</p>
      </div>
    );
  }

  if (status === 'authenticated' || ['/login', '/register', '/auth/callback', '/auth/desktop-callback'].includes(pathname)) {
    return (
      <>
        {children}
        <FloatingStopwatchButton isVisible={pathname !== '/login'} />
        <AppVersionFooter />
      </>
    );
  }

  return null;
}
