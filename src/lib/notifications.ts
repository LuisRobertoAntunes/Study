export type NotificationCategory =
  | 'achievements'
  | 'overdueReviews'
  | 'pomodoro'
  | 'scheduledReviews';

export type NotificationPreferences = Record<NotificationCategory, boolean>;
export type NotificationSchedule = string[];

export const NOTIFICATION_PREFERENCES_KEY = 'studyNotificationPreferences';
export const NOTIFICATION_SCHEDULE_KEY = 'studyNotificationSchedule';
export const NOTIFICATION_PREFERENCES_CHANGED_EVENT = 'study:notification-preferences-changed';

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

export function isNotificationEnabled(category: NotificationCategory): boolean {
  return getNotificationPreferences()[category] === true;
}

export async function requestNotificationPermission(): Promise<NotificationPermission | 'unsupported'> {
  if (typeof window === 'undefined' || !('Notification' in window)) return 'unsupported';
  if (Notification.permission === 'default') return Notification.requestPermission();
  return Notification.permission;
}

export function getNotificationTime(date = new Date()): string {
  return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
}

export function notifyNative(
  category: NotificationCategory,
  title: string,
  body: string,
): boolean {
  if (
    typeof window === 'undefined' ||
    !isNotificationEnabled(category) ||
    !('Notification' in window) ||
    Notification.permission !== 'granted'
  ) {
    return false;
  }

  new Notification(title, { body });
  return true;
}

export function notifyTestNative(title = 'Teste de notificação', body = 'As notificações do Study estão funcionando.'): boolean {
  if (
    typeof window === 'undefined' ||
    !('Notification' in window) ||
    Notification.permission !== 'granted'
  ) {
    return false;
  }

  new Notification(title, { body });
  return true;
}
