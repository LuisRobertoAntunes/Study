'use client';

import React, { useEffect } from 'react';
import FloatingStopwatchButton from './FloatingStopwatchButton';
import AppVersionFooter from './AppVersionFooter';
import { Chart, ArcElement, Tooltip, Legend, CategoryScale, LinearScale, PointElement, LineElement, Title, BarElement } from 'chart.js';
import { useSession } from 'next-auth/react';
import { useRouter, usePathname } from 'next/navigation';

Chart.register(ArcElement, Tooltip, Legend, CategoryScale, LinearScale, PointElement, LineElement, Title, BarElement);

export default function ClientLayoutWrapper({
  children,
}: {
  children: React.ReactNode;
}) {
  const { data: session, status } = useSession();
  const router = useRouter();
  const pathname = usePathname();
  const isDevPixelRoute = process.env.NODE_ENV === 'development'
    && ['/pixel-preview', '/perfil', '/conquistas'].includes(pathname);
  const isPublicPath = ['/login', '/register', '/auth/callback', '/auth/desktop-callback'].includes(pathname)
    || isDevPixelRoute;

  useEffect(() => {
    // Define public paths that don't require authentication
    const publicPaths = ['/login', '/register', '/auth/callback', '/auth/desktop-callback'];

    // If not loading and not authenticated, and not on a public path, redirect to login
    if (status === 'unauthenticated' && !isPublicPath) {
      router.push('/login');
    }
    // If authenticated and on a login/register page, redirect to dashboard
    if (status === 'authenticated' && publicPaths.includes(pathname)) {
      router.push('/dashboard');
    }
  }, [status, router, pathname, isPublicPath]); // Re-run when status, router, pathname changes

  if (status === 'loading') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-100 dark:bg-gray-900">
        <p className="text-gray-800 dark:text-gray-100">Carregando...</p>
      </div>
    );
  }

  // Only render children if authenticated or on a public path
  if (status === 'authenticated' || isPublicPath) {
    return (
      <>
        {children}
        <FloatingStopwatchButton isVisible={pathname !== '/login'} />
        <AppVersionFooter />
      </>
    );
  }

  // Fallback for unauthenticated users on protected routes (should be redirected by useEffect)
  return null;
}
