export type NotificationCategory =
  | 'achievements'
  | 'overdueReviews'
  | 'pomodoro'
  | 'scheduledReviews';

export type NotificationPreferences = Record<NotificationCategory, boolean>;

export const NOTIFICATION_PREFERENCES_KEY = 'studyNotificationPreferences';

export const defaultNotificationPreferences: NotificationPreferences = {
  achievements: false,
  overdueReviews: false,
  pomodoro: false,
  scheduledReviews: false,
};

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
