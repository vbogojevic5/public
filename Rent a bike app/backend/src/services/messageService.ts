import { z } from 'zod';
import prisma from '../config/database';
import { AppError } from '../utils/errors';
import * as adminNotificationService from './adminNotificationService';
import * as notificationService from './notificationService';
import { AdminNotificationType } from '@prisma/client';

const sendMessageSchema = z.object({
  messageText: z.string().min(1, 'Message text is required'),
  photoUrl: z.string().optional(),
});

export const sendUserMessage = async (
  userId: string,
  data: z.infer<typeof sendMessageSchema>
) => {
  const validatedData = sendMessageSchema.parse(data);

  const message = await prisma.message.create({
    data: {
      userId,
      messageText: validatedData.messageText,
      photoUrl: validatedData.photoUrl,
      isFromAdmin: false,
    },
    include: {
      user: {
        select: {
          id: true,
          email: true,
          firstName: true,
          lastName: true,
        },
      },
    },
  });

  // Notify admins of new message from user
  const userName = `${message.user.firstName} ${message.user.lastName}`.trim() || message.user.email;
  const messagePreview =
    validatedData.messageText.length > 60
      ? validatedData.messageText.slice(0, 60) + '...'
      : validatedData.messageText;
  await adminNotificationService
    .createAdminNotification(
      AdminNotificationType.NEW_MESSAGE,
      `New message from ${userName}`,
      messagePreview,
      'message',
      userId
    )
    .catch((err) => console.error('Failed to create admin notification:', err));

  return message;
};

export const sendAdminMessage = async (
  userId: string,
  adminId: string,
  data: z.infer<typeof sendMessageSchema>
) => {
  const validatedData = sendMessageSchema.parse(data);

  // Verify user exists
  const user = await prisma.user.findUnique({
    where: { id: userId },
  });

  if (!user) {
    throw new AppError('User not found', 404);
  }

  const message = await prisma.message.create({
    data: {
      userId,
      adminId,
      messageText: validatedData.messageText,
      photoUrl: validatedData.photoUrl,
      isFromAdmin: true,
    },
    include: {
      user: {
        select: {
          id: true,
          email: true,
          firstName: true,
          lastName: true,
        },
      },
    },
  });

  // Notify user of new support message
  const preview =
    validatedData.messageText.length > 80
      ? validatedData.messageText.slice(0, 80) + '...'
      : validatedData.messageText;
  await notificationService
    .createNotification(
      userId,
      'ADMIN_REPLY',
      'New message from support',
      preview
    )
    .catch((err) => console.error('Failed to create admin-reply notification:', err));

  return message;
};

export const getMessages = async (userId: string) => {
  const messages = await prisma.message.findMany({
    where: { userId },
    orderBy: { createdAt: 'asc' },
    include: {
      user: {
        select: {
          id: true,
          email: true,
          firstName: true,
          lastName: true,
        },
      },
    },
  });

  return messages;
};

export const getUnreadCount = async (userId: string) => {
  // For now, we'll return 0 as we don't have a read/unread system
  // This can be enhanced later with a read status field
  return 0;
};

export const getAllUserMessages = async () => {
  const users = await prisma.user.findMany({
    where: {
      messages: { some: {} },
    },
    select: {
      id: true,
      email: true,
      firstName: true,
      lastName: true,
    },
  });

  const usersWithPreview = await Promise.all(
    users.map(async (u) => {
      const latest = await prisma.message.findFirst({
        where: { userId: u.id },
        orderBy: { createdAt: 'desc' },
        select: { messageText: true, createdAt: true, isFromAdmin: true },
      });
      return { ...u, latestMessage: latest };
    })
  );

  return usersWithPreview;
};

/** Admin: get all messages for a specific user (conversation with support) */
export const getMessagesForUserAsAdmin = async (userId: string) => {
  const messages = await prisma.message.findMany({
    where: { userId },
    orderBy: { createdAt: 'asc' },
    include: {
      user: {
        select: {
          id: true,
          email: true,
          firstName: true,
          lastName: true,
        },
      },
    },
  });
  return messages;
};
