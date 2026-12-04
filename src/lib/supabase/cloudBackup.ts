import { getSupabaseClient } from './client';

export interface StudyBackupPayload {
  plans: Array<{ fileName: string; content: unknown }>;
  cycles?: Array<{ fileName: string; content: unknown }>;
  clientData: { version: 3; [key: string]: unknown };
}

export interface CloudBackupRecord {
  payload: StudyBackupPayload;
  updated_at: string;
}

export function isStudyBackupPayload(value: unknown): value is StudyBackupPayload {
  if (!value || typeof value !== 'object') return false;
  const candidate = value as Record<string, unknown>;
  if (!Array.isArray(candidate.plans) || !candidate.clientData || typeof candidate.clientData !== 'object') return false;
  const clientData = candidate.clientData as Record<string, unknown>;
  if (clientData.version !== 3) return false;
  if (candidate.cycles !== undefined && !Array.isArray(candidate.cycles)) return false;
  return candidate.plans.every((entry) => {
    if (!entry || typeof entry !== 'object') return false;
    const plan = entry as Record<string, unknown>;
    return typeof plan.fileName === 'string' && 'content' in plan;
  });
}

export function assertStudyBackupPayload(value: unknown): asserts value is StudyBackupPayload {
  if (!isStudyBackupPayload(value)) {
    throw new Error('A cópia remota não tem o formato de backup Study v3 esperado. Os dados locais não foram alterados.');
  }
}

export async function fetchCloudBackup(userId: string): Promise<CloudBackupRecord | null> {
  const client = getSupabaseClient();
  if (!client) throw new Error('A integração Supabase ainda não está configurada neste build.');

  const { data, error } = await client
    .from('study_cloud_backups')
    .select('payload, updated_at')
    .eq('user_id', userId)
    .maybeSingle();

  if (error) throw error;
  if (!data) return null;

  return {
    payload: data.payload as StudyBackupPayload,
    updated_at: data.updated_at as string,
  };
}
