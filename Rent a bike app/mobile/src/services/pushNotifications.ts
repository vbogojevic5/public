import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import Constants from 'expo-constants';
import api from './api';


Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
  }),
});

let lastRegisteredToken: string | null = null;

export async function registerForPushNotifications(): Promise<string | null> {
  if (Platform.OS === 'web') return null;

  const { status: existingStatus } = await Notifications.getPermissionsAsync();
  let finalStatus = existingStatus;

  if (existingStatus !== 'granted') {
    const { status } = await Notifications.requestPermissionsAsync();
    finalStatus = status;
    if (finalStatus !== 'granted') return null;
  }

  const projectId =
    Constants?.expoConfig?.extra?.eas?.projectId ??
    (Constants as { easConfig?: { projectId?: string } })?.easConfig?.projectId;
  if (!projectId) {
    console.warn(
      'Push notifications: No EAS projectId. Run "npx eas init" in the mobile folder, or add "extra": { "eas": { "projectId": "<your-uuid>" } } to app.json.'
    );
    return null;
  }

  const tokenData = await Notifications.getExpoPushTokenAsync({ projectId });
  const token = tokenData?.data ?? null;
  if (!token) return null;

  lastRegisteredToken = token;
  return token;
}

export async function registerPushTokenWithBackend(): Promise<void> {
  try {
    const token = await registerForPushNotifications();
    if (token) {
      await api.post('/notifications/push-token', { token });
    }
  } catch (e) {
    console.warn('Push token registration failed:', e);
  }
}

export async function unregisterPushTokenFromBackend(): Promise<void> {
  if (!lastRegisteredToken) return;
  try {
    await api.delete('/notifications/push-token', { data: { token: lastRegisteredToken } });
  } catch (_) {}
  lastRegisteredToken = null;
}

export function addNotificationResponseListener(
  callback: (response: Notifications.NotificationResponse) => void
): Notifications.EventSubscription {
  return Notifications.addNotificationResponseReceivedListener(callback);
}

export function addNotificationReceivedListener(
  callback: (notification: Notifications.Notification) => void
): Notifications.EventSubscription {
  return Notifications.addNotificationReceivedListener(callback);
}
