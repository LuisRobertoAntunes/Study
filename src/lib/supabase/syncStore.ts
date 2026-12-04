import { getSupabaseClient } from './client';

export interface StudySyncSnapshot {
  user_id: string;
  payload: unknown;
  format_version: 3;
  updated_at: string;
  revision: number;
  tombstones: unknown;
  conflicts: unknown[];
}

export interface StudySyncWrite {
  payload: unknown;
  tombstones: unknown;
  conflicts: unknown[];
}

const SNAPSHOT_COLUMNS = 'user_id, payload, format_version, updated_at, revision, tombstones, conflicts';

/** Reads the authenticated user's server snapshot; returns null when no row exists. */
export async function readSyncSnapshot(userId: string): Promise<StudySyncSnapshot | null> {
  const client = getSupabaseClient();
  if (!client) throw new Error('A integração Supabase ainda não está configurada neste build.');

  const { data, error } = await client
    .from('study_cloud_backups')
    .select(SNAPSHOT_COLUMNS)
    .eq('user_id', userId)
    .maybeSingle();

  if (error) throw error;
  return data as StudySyncSnapshot | null;
}

/**
 * Persists a snapshot using insert-only creation (expectedRevision=null) or
 * compare-and-swap update. Returns null when the expected revision is stale;
 * insert errors, including concurrent unique-key races, are propagated as errors.
 */
export async function compareAndSwapSyncSnapshot(
  userId: string,
  expectedRevision: number | null,
  write: StudySyncWrite,
): Promise<StudySyncSnapshot | null> {
  const client = getSupabaseClient();
  if (!client) throw new Error('A integração Supabase ainda não está configurada neste build.');

  if (expectedRevision === null) {
    const { data, error } = await client
      .from('study_cloud_backups')
      .insert({
        user_id: userId,
        payload: write.payload,
        format_version: 3,
        revision: 1,
        tombstones: write.tombstones,
        conflicts: write.conflicts,
      })
      .select(SNAPSHOT_COLUMNS)
      .single();

    if (error) throw error;
    return data as StudySyncSnapshot;
  }

  const { data, error } = await client
    .from('study_cloud_backups')
    .update({
      payload: write.payload,
      format_version: 3,
      revision: expectedRevision + 1,
      tombstones: write.tombstones,
      conflicts: write.conflicts,
    })
    .eq('user_id', userId)
    .eq('revision', expectedRevision)
    .select(SNAPSHOT_COLUMNS)
    .maybeSingle();

  if (error) throw error;
  return data as StudySyncSnapshot | null;
}
