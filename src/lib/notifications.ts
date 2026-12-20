export type NotificationCategory =
  | 'achievements'
  | 'overdueReviews'
  | 'pomodoro'
  | 'scheduledReviews';

export type NotificationPreferences = Record<NotificationCategory, boolean>;
export type NotificationSchedule = string[];

export interface NotificationToastMessage {
  category: NotificationCategory;
  title: string;
  body: string;
  variant?: 'cycleCompletion';
}

export const NOTIFICATION_PREFERENCES_KEY = 'studyNotificationPreferences';
export const NOTIFICATION_SCHEDULE_KEY = 'studyNotificationSchedule';
export const NOTIFICATION_PREFERENCES_CHANGED_EVENT = 'study:notification-preferences-changed';
export const NOTIFICATION_TOAST_EVENT = 'study:notification-toast';

export const defaultNotificationPreferences: NotificationPreferences = {
  achievements: false,
  overdueReviews: false,
  pomodoro: false,
  scheduledReviews: false,
};

export const defaultNotificationSchedule: NotificationSchedule = ['09:00'];

export function getNotificationPreferences(): NotificationPreferences {
  if (typeof window === 'undefined') return defaultNotificationPreferences;

  try {
    const saved = JSON.parse(
      window.localStorage.getItem(NOTIFICATION_PREFERENCES_KEY) || '{}',
    ) as Partial<NotificationPreferences>;

    return { ...defaultNotificationPreferences, ...saved };
  } catch {
    return defaultNotificationPreferences;
  }
}

export function saveNotificationPreferences(preferences: NotificationPreferences): void {
  if (typeof window !== 'undefined') {
    window.localStorage.setItem(NOTIFICATION_PREFERENCES_KEY, JSON.stringify(preferences));
    window.dispatchEvent(new Event(NOTIFICATION_PREFERENCES_CHANGED_EVENT));
  }
}

export function getNotificationSchedule(): NotificationSchedule {
  if (typeof window === 'undefined') return defaultNotificationSchedule;

  try {
    const saved = JSON.parse(
      window.localStorage.getItem(NOTIFICATION_SCHEDULE_KEY) || 'null',
    );
    if (!Array.isArray(saved)) return defaultNotificationSchedule;

    return Array.from(new Set(
      saved.filter((time): time is string => typeof time === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(time)),
    )).sort();
  } catch {
    return defaultNotificationSchedule;
  }
}

export function saveNotificationSchedule(schedule: NotificationSchedule): void {
  if (typeof window !== 'undefined') {
    const normalized = Array.from(new Set(
      schedule.filter((time) => /^([01]\d|2[0-3]):[0-5]\d$/.test(time)),
    )).sort();
    window.localStorage.setItem(NOTIFICATION_SCHEDULE_KEY, JSON.stringify(normalized));
  }
}

export function getNotificationTime(date = new Date()): string {
  return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
}

export function isNotificationEnabled(category: NotificationCategory): boolean {
  return getNotificationPreferences()[category] === true;
}

/** Envia um evento local para o gerenciador de toasts; nunca usa a API de notificações do sistema. */
export function showNotificationToast(
  category: NotificationCategory,
  title: string,
  body: string,
  variant?: NotificationToastMessage['variant'],
): boolean {
  if (typeof window === 'undefined' || !isNotificationEnabled(category)) return false;

  window.dispatchEvent(new CustomEvent<NotificationToastMessage>(NOTIFICATION_TOAST_EVENT, {
    detail: { category, title, body, variant },
  }));
  return true;
}


export type NotificationSound = Extract<NotificationCategory, 'overdueReviews' | 'scheduledReviews' | 'pomodoro'>;

/** Toca um aviso curto e distinto para cada categoria, sem depender de arquivos de áudio externos. */
export function playNotificationSound(sound: NotificationSound): void {
  if (typeof window === 'undefined') return;

  const patterns: Record<NotificationSound, { notes: number[]; wave: OscillatorType; spacing: number; duration: number; volume: number }> = {
    overdueReviews: { notes: [392, 311, 247], wave: 'triangle', spacing: 0.13, duration: 0.52, volume: 0.09 },
    scheduledReviews: { notes: [587.33, 783.99], wave: 'sine', spacing: 0.12, duration: 0.48, volume: 0.075 },
    pomodoro: { notes: [880, 1108.73, 1318.51], wave: 'sine', spacing: 0.09, duration: 0.62, volume: 0.085 },
  };

  try {
    const AudioContextClass = window.AudioContext || (window as typeof window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioContextClass) return;

    const context = new AudioContextClass();
    const pattern = patterns[sound];
    pattern.notes.forEach((frequency, index) => {
      const start = context.currentTime + index * pattern.spacing;
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      oscillator.type = pattern.wave;
      oscillator.frequency.setValueAtTime(frequency, start);
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(pattern.volume, start + 0.018);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + pattern.duration / pattern.notes.length + 0.08);
      oscillator.connect(gain);
      gain.connect(context.destination);
      oscillator.start(start);
      oscillator.stop(start + pattern.duration / pattern.notes.length + 0.1);
    });

    window.setTimeout(() => void context.close(), (pattern.duration + 0.3) * 1000);
  } catch {
    // O navegador pode bloquear áudio se ainda não houve interação do usuário.
  }
}
