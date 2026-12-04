import { assertStudyBackupPayload, isStudyBackupPayload, type StudyBackupPayload } from './cloudBackup';
import { mergeStudyBackups, type StudyMergeConflict, type StudyTombstone } from './mergeStudyBackups';
import { compareAndSwapSyncSnapshot, readSyncSnapshot, type StudySyncSnapshot } from './syncStore';
import { isResolvedStudyConflict, prepareStudyConflictDecision, studyConflictIdentity, type StudyConflictSide } from './conflictResolution';

export type SyncState = 'synced' | 'pending' | 'offline' | 'conflict' | 'failed';
export interface SyncResult {
  payload: StudyBackupPayload;
  snapshot: StudySyncSnapshot | null;
  conflicts: unknown[];
  localNeedsUpdate: boolean;
}

const STATE_EVENT = 'study:sync-state';
const EMPTY_PAYLOAD = (): StudyBackupPayload => ({ plans: [], cycles: [], clientData: { version: 3 } });
const stable = (value: unknown): string => {
  if (Array.isArray(value)) return `[${value.map(stable).join(',')}]`;
  if (value && typeof value === 'object') return `{${Object.keys(value as object).filter(k => (value as Record<string, unknown>)[k] !== undefined).sort().map(k => `${JSON.stringify(k)}:${stable((value as Record<string, unknown>)[k])}`).join(',')}}`;
  return JSON.stringify(value);
}
function namespacedStorageKey(namespace: string, userId: string): string {
  if (!userId) throw new Error('userId é obrigatório para acessar o estado de sincronização.');
  return `study:${namespace}:${encodeURIComponent(userId)}`;
}
export const syncBaseStorageKey = (userId: string) => namespacedStorageKey('syncBaseV3', userId);
export const syncPendingStorageKey = (userId: string) => namespacedStorageKey('syncPendingV3', userId);
/** Marks an intentional device-side deletion and pauses automatic sync until explicit action. */
export const syncPausedStorageKey = (userId: string) => namespacedStorageKey('syncPausedV3', userId);

export function publishSyncState(state: SyncState, message?: string) {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent(STATE_EVENT, { detail: { state, message } }));
}
export function subscribeSyncState(callback: (state: SyncState, message?: string) => void) {
  if (typeof window === 'undefined') return () => undefined;
  const listener = (event: Event) => {
    const detail = (event as CustomEvent<{ state: SyncState; message?: string }>).detail;
    callback(detail.state, detail.message);
  };
  window.addEventListener(STATE_EVENT, listener);
  return () => window.removeEventListener(STATE_EVENT, listener);
}
export function readSyncBase(userId: string): StudyBackupPayload | null {
  if (typeof localStorage === 'undefined') return null;
  try {
    const value = JSON.parse(localStorage.getItem(syncBaseStorageKey(userId)) || 'null');
    return isStudyBackupPayload(value) ? value : null;
  } catch { return null; }
}
export function saveSyncBase(userId: string, payload: StudyBackupPayload) {
  if (typeof localStorage !== 'undefined') localStorage.setItem(syncBaseStorageKey(userId), JSON.stringify(payload));
}
export function isBackupEmpty(payload: StudyBackupPayload) {
  return payload.plans.length === 0 && (payload.cycles?.length ?? 0) === 0;
}
function normalizeTombstones(value: unknown): StudyTombstone[] {
  if (Array.isArray(value)) return value as StudyTombstone[];
  if (value && typeof value === 'object' && Array.isArray((value as { entries?: unknown }).entries)) return (value as { entries: StudyTombstone[] }).entries;
  return [];
}
function unionConflicts(...groups: unknown[][]): unknown[] {
  const items = new Map<string, unknown>();
  for (const group of groups) for (const conflict of group) {
    if (conflict && typeof conflict === 'object' && !Array.isArray(conflict)) {
      const entry = conflict as Record<string, unknown>;
      if (Object.prototype.hasOwnProperty.call(entry, 'local') &&
          Object.prototype.hasOwnProperty.call(entry, 'remote') &&
          stable(entry.local) === stable(entry.remote)) continue;
    }
    const id = studyConflictIdentity(conflict);
    const current = items.get(id);
    if (!current || isResolvedStudyConflict(conflict) || !isResolvedStudyConflict(current)) items.set(id, conflict);
  }
  return [...items.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([, value]) => value);
}
function comparableConflicts(values: unknown[]) {
  const normalized = values.map(value => value && typeof value === 'object' && !Array.isArray(value)
    ? Object.fromEntries(Object.entries(value as Record<string, unknown>).filter(([, field]) => field !== undefined))
    : value);
  return stable(normalized);
}

/** Keeps one complete side as authoritative and persists it by revision CAS. */
export async function resolveStudyConflicts(
  userId: string,
  expectedRevision: number,
  localPayload: unknown,
  choice: StudyConflictSide,
): Promise<StudySyncSnapshot> {
  const current = await readSyncSnapshot(userId);
  if (!current) throw new Error('A cópia na nuvem não está mais disponível. Atualize a tela e tente novamente.');
  if (current.revision !== expectedRevision) throw new Error('Os dados mudaram enquanto você analisava. Nenhuma versão foi substituída; atualize a comparação e escolha novamente.');
  assertStudyBackupPayload(current.payload);
  const storedConflicts = Array.isArray(current.conflicts) ? current.conflicts : [];
  const selectedPayload = choice === 'local' ? localPayload : current.payload;
  assertStudyBackupPayload(selectedPayload);
  const write = prepareStudyConflictDecision(selectedPayload, storedConflicts, choice);
  const saved = await compareAndSwapSyncSnapshot(userId, expectedRevision, write);
  if (!saved) throw new Error('Os dados mudaram enquanto você confirmava. Nenhuma versão foi substituída; atualize a comparação e escolha novamente.');
  return saved;
}

/** Merges a persisted local v3 snapshot with the latest remote revision without last-writer-wins. */
export async function synchronizeStudyData(
  userId: string,
  localPayload: unknown,
  basePayload: unknown = readSyncBase(userId) ?? EMPTY_PAYLOAD(),
): Promise<SyncResult> {
  assertStudyBackupPayload(localPayload);
  const local = localPayload;
  const base = isStudyBackupPayload(basePayload) ? basePayload : EMPTY_PAYLOAD();
  for (let attempt = 0; attempt < 8; attempt += 1) {
    const current = await readSyncSnapshot(userId);
    if (!current) {
      if (isBackupEmpty(local)) return { payload: local, snapshot: null, conflicts: [], localNeedsUpdate: false };
      let created: StudySyncSnapshot | null;
      try {
        created = await compareAndSwapSyncSnapshot(userId, null, {
          payload: local, tombstones: [], conflicts: [],
        });
      } catch (error) {
        // Another device may have inserted the first row after our read.
        if ((error as { code?: string } | null)?.code === '23505') continue;
        throw error;
      }
      if (created) return { payload: local, snapshot: created, conflicts: [], localNeedsUpdate: false };
      continue;
    }
    assertStudyBackupPayload(current.payload);
    const remote = current.payload;

    // On a first login with an empty device, the existing cloud snapshot is authoritative.
    if (isBackupEmpty(local) && isBackupEmpty(base) && !isBackupEmpty(remote)) {
      const conflicts = (current.conflicts || []).filter(conflict => !isResolvedStudyConflict(conflict));
      return { payload: remote, snapshot: current, conflicts, localNeedsUpdate: true };
    }

    const merged = mergeStudyBackups(base, local, remote, normalizeTombstones(current.tombstones));
    const conflicts = unionConflicts(current.conflicts || [], merged.conflicts as StudyMergeConflict[]);
    const sameAsCloud = stable(merged.payload) === stable(remote);
    const sameTombstones = stable(normalizeTombstones(current.tombstones)) === stable(merged.tombstones);
    const sameConflicts = comparableConflicts(current.conflicts || []) === comparableConflicts(conflicts);
    if (sameAsCloud && sameTombstones && sameConflicts) {
      return { payload: remote, snapshot: current, conflicts: conflicts.filter(conflict => !isResolvedStudyConflict(conflict)), localNeedsUpdate: stable(local) !== stable(remote) };
    }

    const saved = await compareAndSwapSyncSnapshot(userId, current.revision, {
      payload: merged.payload,
      tombstones: merged.tombstones as unknown as Record<string, unknown>,
      conflicts,
    });
    if (!saved) continue;
    const unresolved = conflicts.filter(conflict => !isResolvedStudyConflict(conflict));
    return { payload: merged.payload, snapshot: saved, conflicts: unresolved, localNeedsUpdate: stable(local) !== stable(merged.payload) };
  }
  throw new Error('A cópia na nuvem mudou repetidamente durante a sincronização. As alterações locais foram mantidas; tente novamente quando a rede estabilizar.');
}
