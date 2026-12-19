import { NextAuthOptions } from 'next-auth';
import CredentialsProvider from 'next-auth/providers/credentials';
import bcrypt from 'bcryptjs';
import { getUserByUsername } from './users';
import { createClient } from '@supabase/supabase-js';

type StudyAuthSource = 'local' | 'supabase';

function getServerSupabaseClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const key = (process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY)?.trim();
  if (!url || !key) return null;
  return createClient(url, key, {
    auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false },
  });
}

export const authOptions: NextAuthOptions = {
  secret: process.env.NEXTAUTH_SECRET,
  providers: [
    CredentialsProvider({
      id: 'credentials',
      name: 'Credentials',
      credentials: {
        username: { label: 'Username', type: 'text' },
        password: { label: 'Password', type: 'password' },
      },
      async authorize(credentials) {
        if (!credentials) return null;

        const user = await getUserByUsername(credentials.username);
        if (user && bcrypt.compareSync(credentials.password, user.password)) {
          return { id: user.id, name: user.username, email: user.username, authSource: 'local' as StudyAuthSource };
        }
        return null;
      },
    }),
    CredentialsProvider({
      id: 'supabase',
      name: 'Supabase',
      credentials: {
        accessToken: { label: 'Supabase access token', type: 'text' },
      },
      async authorize(credentials) {
        const accessToken = credentials?.accessToken;
        const supabase = getServerSupabaseClient();
        if (!accessToken || !supabase) return null;

        const { data, error } = await supabase.auth.getUser(accessToken);
        if (error || !data.user) return null;

        const user = data.user;
        const metadata = user.user_metadata || {};
        const name = metadata.full_name || metadata.name || user.email || 'Study';
        return {
          id: user.id,
          name: String(name),
          email: user.email || null,
          authSource: 'supabase' as StudyAuthSource,
        };
      },
    }),
  ],
  session: {
    strategy: 'jwt',
  },
  callbacks: {
    async jwt({ token, user, trigger, session }) {
      if (user) {
        token.id = user.id;
        token.authSource = (user as typeof user & { authSource?: StudyAuthSource }).authSource;
      }
      if (trigger === 'update' && session?.user?.name) token.name = session.user.name;
      return token;
    },
    async session({ session, token }) {
      if (token.id && session.user) session.user.id = token.id;
      if (session.user) session.user.authSource = token.authSource;
      return session;
    },
  },
  pages: {
    signIn: '/login',
  },
};
