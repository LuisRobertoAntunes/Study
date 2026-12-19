import { getServerSession } from 'next-auth';
import type { Session } from 'next-auth';
import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { authOptions } from '@/lib/auth';
import { deleteUserById, deleteUserDataById, updateUsernameById } from '@/lib/users';

function getAdminSupabaseClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const serviceRoleKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY)?.trim();
  if (!url || !serviceRoleKey) return null;
  return createClient(url, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false },
  });
}

function getSessionUser(session: Session | null) {
  const user = session?.user;
  if (!user?.id) return null;
  return user;
}

function validateName(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const name = value.trim().replace(/\s+/g, ' ');
  if (name.length < 2 || name.length > 80) return null;
  return name;
}

export async function PATCH(request: Request) {
  const session = await getServerSession(authOptions);
  const user = getSessionUser(session);
  if (!user) return NextResponse.json({ error: 'Você precisa estar autenticado.' }, { status: 401 });

  const body = await request.json().catch(() => null) as { name?: unknown } | null;
  const name = validateName(body?.name);
  if (!name) return NextResponse.json({ error: 'Informe um nome entre 2 e 80 caracteres.' }, { status: 400 });

  if (user.authSource === 'local') {
    const updated = await updateUsernameById(user.id, name);
    if (!updated) return NextResponse.json({ error: 'Usuário local não encontrado.' }, { status: 404 });
    return NextResponse.json({ name: updated.username });
  }

  const admin = getAdminSupabaseClient();
  if (!admin) return NextResponse.json({ error: 'A administração segura do Supabase não está configurada neste build.' }, { status: 503 });
  const { error } = await admin.auth.admin.updateUserById(user.id, {
    user_metadata: { full_name: name, name },
  });
  if (error) return NextResponse.json({ error: 'Não foi possível atualizar seu nome no Supabase.' }, { status: 502 });
  return NextResponse.json({ name });
}

export async function DELETE() {
  const session = await getServerSession(authOptions);
  const user = getSessionUser(session);
  if (!user) return NextResponse.json({ error: 'Você precisa estar autenticado.' }, { status: 401 });

  if (user.authSource === 'local') {
    await deleteUserDataById(user.id);
    const deleted = await deleteUserById(user.id);
    if (!deleted) return NextResponse.json({ error: 'Usuário local não encontrado.' }, { status: 404 });
    return NextResponse.json({ deleted: true });
  }

  const admin = getAdminSupabaseClient();
  if (!admin) return NextResponse.json({ error: 'A administração segura do Supabase não está configurada neste build.' }, { status: 503 });

  const { error: backupError } = await admin.from('study_cloud_backups').delete().eq('user_id', user.id);
  if (backupError) return NextResponse.json({ error: 'Não foi possível apagar os dados sincronizados do Supabase.' }, { status: 502 });

  const { error: userError } = await admin.auth.admin.deleteUser(user.id);
  if (userError) return NextResponse.json({ error: 'Os dados foram removidos, mas não foi possível excluir a conta Supabase.' }, { status: 502 });
  await deleteUserDataById(user.id);
  return NextResponse.json({ deleted: true });
}
