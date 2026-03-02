import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

const ANDROID_CHANNEL_ID = 'reminders';

/** Storage key for the daily 7am "schedule tasks" notification identifier (so we can cancel/reschedule). */
const DAILY_MORNING_REMINDER_STORAGE_KEY = 'levelup_daily_morning_reminder_id';

type ScheduleOptions = {
  id: string;
  title: string;
  body?: string;
  triggerAt: Date;
};

export async function initNotifications(): Promise<void> {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowAlert: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });

  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync(ANDROID_CHANNEL_ID, {
      name: 'Reminders',
      importance: Notifications.AndroidImportance.HIGH,
      sound: 'default',
      vibrationPattern: [0, 250, 250, 250],
      lightColor: '#FFFFFF',
    });
  }
}

export async function ensurePermission(): Promise<{ granted: boolean }> {
  const settings = await Notifications.getPermissionsAsync();
  if (settings.granted || settings.ios?.status === Notifications.IosAuthorizationStatus.AUTHORIZED) {
    return { granted: true };
  }
  const request = await Notifications.requestPermissionsAsync();
  const granted =
    request.granted ||
    request.ios?.status === Notifications.IosAuthorizationStatus.AUTHORIZED ||
    request.ios?.status === Notifications.IosAuthorizationStatus.PROVISIONAL;
  return { granted };
}

export async function scheduleReminder(options: ScheduleOptions): Promise<string | null> {
  const { triggerAt, title, body } = options;
  const { granted } = await ensurePermission();
  if (!granted) return null;

  const trigger: Notifications.NotificationTriggerInput = {
    type: Notifications.SchedulableTriggerInputTypes.DATE,
    date: triggerAt,
    ...(Platform.OS === 'android' && { channelId: ANDROID_CHANNEL_ID }),
  };

  const identifier = await Notifications.scheduleNotificationAsync({
    content: {
      title,
      body,
      sound: 'default',
      ...(Platform.OS === 'android' && { channelId: ANDROID_CHANNEL_ID }),
    },
    trigger,
  });
  return identifier;
}

export async function cancelReminder(notificationId: string): Promise<void> {
  if (!notificationId) return;
  try {
    await Notifications.cancelScheduledNotificationAsync(notificationId);
  } catch {
    // ignore cancellation errors
  }
}

export async function rescheduleReminder(
  oldNotificationId: string | null | undefined,
  options: ScheduleOptions
): Promise<string | null> {
  if (oldNotificationId) {
    await cancelReminder(oldNotificationId);
  }
  return scheduleReminder(options);
}

/** Returns the next 7:00 AM (local time) as a Date. */
function getNext7am(): Date {
  const next = new Date();
  next.setHours(7, 0, 0, 0);
  if (next.getTime() <= Date.now()) {
    next.setDate(next.getDate() + 1);
  }
  return next;
}

/** Schedules a daily 7am notification asking the user to schedule tasks for today. Idempotent: cancels any existing one first. */
export async function scheduleDailyMorningScheduleReminder(): Promise<void> {
  const { granted } = await ensurePermission();
  if (!granted) return;

  try {
    const existingId = await AsyncStorage.getItem(DAILY_MORNING_REMINDER_STORAGE_KEY);
    if (existingId) {
      await Notifications.cancelScheduledNotificationAsync(existingId);
      await AsyncStorage.removeItem(DAILY_MORNING_REMINDER_STORAGE_KEY);
    }
  } catch {
    // ignore
  }

  const content = {
    title: 'Plan your day',
    body: 'Schedule your tasks for today.',
    sound: 'default' as const,
    ...(Platform.OS === 'android' && { channelId: ANDROID_CHANNEL_ID }),
  };

  if (Platform.OS === 'android') {
    // Android may not support DAILY trigger; use one-time DATE for next 7am and reschedule on next app open.
    const trigger: Notifications.NotificationTriggerInput = {
      type: Notifications.SchedulableTriggerInputTypes.DATE,
      date: getNext7am(),
      channelId: ANDROID_CHANNEL_ID,
    };
    const identifier = await Notifications.scheduleNotificationAsync({ content, trigger });
    await AsyncStorage.setItem(DAILY_MORNING_REMINDER_STORAGE_KEY, identifier);
  } else {
    const trigger: Notifications.NotificationTriggerInput = {
      type: Notifications.SchedulableTriggerInputTypes.DAILY,
      hour: 7,
      minute: 0,
    };
    const identifier = await Notifications.scheduleNotificationAsync({ content, trigger });
    await AsyncStorage.setItem(DAILY_MORNING_REMINDER_STORAGE_KEY, identifier);
  }
}

