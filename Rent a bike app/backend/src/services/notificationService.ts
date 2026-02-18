import prisma from '../config/database';
import { NotificationType } from '@prisma/client';

const EXPO_PUSH_URL = 'https://exp.host/--/api/v2/push/send';

export const createNotification = async (
  userId: string,
  type: NotificationType,
  title: string,
  message: string
) => {
  const notification = await prisma.notification.create({
    data: {
      userId,
      type,
      title,
      message,
      isRead: false,
    },
  });

  
  sendPushToUser(userId, title, message, { notificationId: notification.id }).catch((err) =>
    console.error('Failed to send push notification:', err)
  );

  return notification;
};

export const registerPushToken = async (userId: string, token: string) => {
  if (!token || !token.startsWith('ExponentPushToken')) return;
  await prisma.pushToken.upsert({
    where: {
      userId_token: { userId, token },
    },
    create: { userId, token },
    update: {},
  });
};

export const unregisterPushToken = async (userId: string, token: string) => {
  await prisma.pushToken.deleteMany({
    where: { userId, token },
  });
};

async function getPushTokensForUser(userId: string): Promise<string[]> {
  const rows = await prisma.pushToken.findMany({
    where: { userId },
    select: { token: true },
  });
  return rows.map((r) => r.token);
}


async function sendPushToUser(
  userId: string,
  title: string,
  body: string,
  data?: Record<string, string>
): Promise<void> {
  const tokens = await getPushTokensForUser(userId);
  if (tokens.length === 0) return;

  const messages = tokens.map((to) => ({
    to,
    title,
    body,
    data: data ?? {},
    sound: 'default',
    channelId: 'default',
  }));

  const res = await fetch(EXPO_PUSH_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify(messages),
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Expo push failed: ${res.status} ${text}`);
  }

  const result = (await res.json()) as { data?: Array<{ status?: string; details?: { error?: string } }> };
  const tickets = result.data ?? [];
  tickets.forEach((ticket: { status?: string; details?: { error?: string } }, i: number) => {
    if (ticket.status === 'error' && ticket.details?.error === 'DeviceNotRegistered') {
      prisma.pushToken.deleteMany({ where: { userId, token: tokens[i] } }).catch(() => {});
    }
  });
}

export const getUserNotifications = async (userId: string) => {
  const notifications = await prisma.notification.findMany({
    where: { userId },
    orderBy: { createdAt: 'desc' },
  });

  return notifications;
};

export const markNotificationAsRead = async (
  userId: string,
  notificationId: string
) => {
  const notification = await prisma.notification.findUnique({
    where: { id: notificationId },
  });

  if (!notification) {
    throw new Error('Notification not found');
  }

  if (notification.userId !== userId) {
    throw new Error('Unauthorized');
  }

  const updated = await prisma.notification.update({
    where: { id: notificationId },
    data: { isRead: true },
  });

  return updated;
};

export const deleteNotification = async (
  userId: string,
  notificationId: string
) => {
  const notification = await prisma.notification.findUnique({
    where: { id: notificationId },
  });

  if (!notification) {
    throw new Error('Notification not found');
  }

  if (notification.userId !== userId) {
    throw new Error('Unauthorized');
  }

  await prisma.notification.delete({
    where: { id: notificationId },
  });

  return { message: 'Notification deleted successfully' };
};
