export interface CycleProgressSession {
  id: string | number;
  subjectId: string;
  duration: number;
}

export interface CycleProgressRecord {
  id?: string;
  subjectId: string;
  studyTime: number;
  countInPlanning?: boolean;
  date?: string;
}

/** Novos registros do planejamento não podem anteceder sua criação; históricos continuam editáveis. */
export function shouldBlockStudyRecordDate(
  date: string,
  cycleCreationDate: string,
  countInPlanning: boolean,
  isEditingExistingRecord: boolean,
): boolean {
  return countInPlanning && !isEditingExistingRecord && date < cycleCreationDate;
}

export function splitRoundedMinutes(minutes: number): { hours: number; minutes: number } {
  const totalMinutes = Math.max(0, Math.round(minutes));
  return {
    hours: Math.floor(totalMinutes / 60),
    minutes: totalMinutes % 60,
  };
}

export function filterCycleRecordsFromTimestamp<T extends { id?: string; date?: string }>(
  records: T[],
  generationTimestamp: number | null,
  generationDateKey: string,
  hasCompletedCycleBaseline: boolean,
): T[] {
  if (!generationTimestamp) return records;
  return records.filter(record => {
    const recordTimestamp = parseInt(String(record.id || '').split('-')[0], 10);
    if (!Number.isNaN(recordTimestamp)) return recordTimestamp >= generationTimestamp;
    const date = record.date || '';
    return hasCompletedCycleBaseline ? date > generationDateKey : date >= generationDateKey;
  });
}

export interface CycleProgressValues {
  numCompletedCycles: number;
  progressInCurrentCycle: number;
  newSessionProgressMap: Record<string, number>;
  totalCycleDuration: number;
}

/**
 * Calcula o progresso da configuração atual sem reavaliar ciclos concluídos
 * antes de uma edição. O baseline preserva a contagem histórica; registros
 * posteriores à edição alimentam somente os ciclos e sessões atuais.
 */
export function calculateCycleProgressValues(
  records: CycleProgressRecord[],
  cycle: CycleProgressSession[] | null,
  completedCyclesBaseline = 0,
): CycleProgressValues {
  if (!cycle || cycle.length === 0) {
    return {
      numCompletedCycles: completedCyclesBaseline,
      progressInCurrentCycle: 0,
      newSessionProgressMap: {},
      totalCycleDuration: 0,
    };
  }

  const sessions = [...cycle];
  const sortedRecords = records
    .filter(record => record.countInPlanning)
    .sort((a, b) => (a.date || '').localeCompare(b.date || ''));
  const totalCycleDuration = sessions.reduce((total, session) => total + session.duration, 0);
  const totalProgressMinutes = sortedRecords.reduce((total, record) => total + record.studyTime / 60000, 0);

  if (totalCycleDuration <= 0) {
    return {
      numCompletedCycles: completedCyclesBaseline,
      progressInCurrentCycle: 0,
      newSessionProgressMap: Object.fromEntries(sessions.map(session => [String(session.id), 0])),
      totalCycleDuration,
    };
  }

  const cyclesCompletedSinceBaseline = Math.floor(totalProgressMinutes / totalCycleDuration);
  const completedCyclesTime = totalCycleDuration * cyclesCompletedSinceBaseline;
  const newSessionProgressMap: Record<string, number> = Object.fromEntries(
    sessions.map(session => [String(session.id), 0]),
  );
  let cumulativeTime = 0;
  let progressInCurrentCycle = 0;

  for (const record of sortedRecords) {
    const recordDuration = record.studyTime / 60000;
    const previousCumulativeTime = cumulativeTime;
    cumulativeTime += recordDuration;
    if (cumulativeTime <= completedCyclesTime) continue;

    const timeToProcess = previousCumulativeTime < completedCyclesTime
      ? cumulativeTime - completedCyclesTime
      : recordDuration;
    progressInCurrentCycle += timeToProcess;
    let remainingTime = timeToProcess;

    for (const session of sessions) {
      if (session.subjectId !== record.subjectId) continue;
      const key = String(session.id);
      const currentProgress = newSessionProgressMap[key] || 0;
      const capacity = session.duration - currentProgress;
      if (capacity <= 0) continue;
      const amount = Math.min(remainingTime, capacity);
      newSessionProgressMap[key] = currentProgress + amount;
      remainingTime -= amount;
      if (remainingTime <= 0) break;
    }
  }

  return {
    numCompletedCycles: completedCyclesBaseline + cyclesCompletedSinceBaseline,
    progressInCurrentCycle,
    newSessionProgressMap,
    totalCycleDuration,
  };
}
