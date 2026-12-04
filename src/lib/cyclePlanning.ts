export interface ManualCycleSubject {
  id: string;
  subject: string;
  color?: string;
}

export interface ManualCycleSession {
  id: string | number;
  subjectId: string;
  subject: string;
  duration: number;
  color: string;
}

export interface ManualCycleSnapshot<T extends ManualCycleSession> {
  sessions: T[];
  totalMinutes: number;
  totalHours: number;
}

function normalizeSubjectName(name: string): string {
  return name.trim().normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase();
}

/** Reassocia sessões manuais antigas às matérias atuais e calcula o total salvo. */
export function buildManualCycleSnapshot<T extends ManualCycleSession>(
  sessions: T[],
  subjects: ManualCycleSubject[],
): ManualCycleSnapshot<T> {
  const subjectsById = new Map(subjects.map(subject => [String(subject.id), subject]));
  const subjectsByName = new Map(subjects.map(subject => [normalizeSubjectName(subject.subject), subject]));

  const normalizedSessions = sessions.map(session => {
    const subject = subjectsById.get(String(session.subjectId)) ?? subjectsByName.get(normalizeSubjectName(session.subject));
    if (!subject) {
      return { ...session, subjectId: String(session.subjectId || session.subject) } as T;
    }
    return {
      ...session,
      subjectId: String(subject.id),
      subject: subject.subject,
      color: subject.color || session.color,
    } as T;
  });

  const totalMinutes = normalizedSessions.reduce((total, session) => {
    const duration = Number(session.duration);
    return total + (Number.isFinite(duration) ? Math.max(0, Math.round(duration)) : 0);
  }, 0);

  return { sessions: normalizedSessions, totalMinutes, totalHours: totalMinutes / 60 };
}
