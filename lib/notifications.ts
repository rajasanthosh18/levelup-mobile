import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

const ANDROID_CHANNEL_ID = 'reminders';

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

