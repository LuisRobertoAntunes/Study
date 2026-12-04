import type { StudyBackupPayload } from './cloudBackup';

export type StudyConflictSide = 'local' | 'remote';

const stable = (value: unknown): string => {
  if (Array.isArray(value)) return `[${value.map(stable).join(',')}]`;
  if (value && typeof value === 'object') return `{${Object.keys(value as object).filter(key => (value as Record<string, unknown>)[key] !== undefined).sort().map(key => `${JSON.stringify(key)}:${stable((value as Record<string, unknown>)[key])}`).join(',')}}`;
  return JSON.stringify(value);
};

export function studyConflictIdentity(value: unknown): string {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return stable(value);
  const conflict = { ...(value as Record<string, unknown>) };
  delete conflict.resolution;
  delete conflict.resolvedAt;
  for (const [key, field] of Object.entries(conflict)) if (field === undefined) delete conflict[key];
  return stable(conflict);
}

export function isResolvedStudyConflict(value: unknown): boolean {
  return !!value && typeof value === 'object' && (value as Record<string, unknown>).resolution !== undefined;
}

/** The chosen complete backup becomes authoritative; all individual conflict details are archived together. */
export function prepareStudyConflictDecision(
  selectedPayload: StudyBackupPayload,
  conflicts: unknown[],
  choice: StudyConflictSide,
) {
  const resolvedAt = new Date().toISOString();
  return {
    payload: JSON.parse(JSON.stringify(selectedPayload)) as StudyBackupPayload,
    // The selected snapshot is now authoritative; stale tombstones must not undo that choice.
    tombstones: [] as unknown[],
    conflicts: conflicts.map(conflict => {
      if (isResolvedStudyConflict(conflict) || !conflict || typeof conflict !== 'object' || Array.isArray(conflict)) return conflict;
      return { ...(conflict as Record<string, unknown>), resolution: choice, resolvedAt };
    }),
  };
}
