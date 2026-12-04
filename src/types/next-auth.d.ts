import { DefaultSession } from 'next-auth';

type StudyAuthSource = 'local' | 'supabase';

/** Extensão do contrato de sessão usado pelo armazenamento por usuário. */
declare module 'next-auth' {
  interface Session {
    user: {
      id: string;
      authSource?: StudyAuthSource;
    } & DefaultSession['user'];
  }

  interface User {
    authSource?: StudyAuthSource;
  }
}

declare module 'next-auth/jwt' {
  interface JWT {
    id?: string;
    authSource?: StudyAuthSource;
  }
}
