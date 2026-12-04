'use client';

import { SessionProvider } from 'next-auth/react';
import React from 'react';
import { DonationModalProvider } from '@/context/DonationModalContext';
import { SupabaseAuthProvider } from '@/context/SupabaseAuthContext';

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <SessionProvider>
      <SupabaseAuthProvider>
        <DonationModalProvider>{children}</DonationModalProvider>
      </SupabaseAuthProvider>
    </SessionProvider>
  );
}
