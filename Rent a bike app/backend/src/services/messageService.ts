import { z } from 'zod';
import prisma from '../config/database';
import { AppError } from '../utils/errors';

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
  // Get all unique user IDs who have sent messages
  const users = await prisma.user.findMany({
    where: {
      messages: {
        some: {},
      },
    },
    include: {
      messages: {
        orderBy: { createdAt: 'desc' },
        take: 1, // Get latest message
      },
    },
  });

  return users;
};
