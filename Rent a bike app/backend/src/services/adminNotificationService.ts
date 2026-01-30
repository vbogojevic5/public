import prisma from '../config/database';
import { AdminNotificationType } from '@prisma/client';

export type AdminNotificationReferenceType = 'problem_report' | 'message';

export const createAdminNotification = async (
  type: AdminNotificationType,
  title: string,
  message: string,
  referenceType: AdminNotificationReferenceType,
  referenceId: string
) => {
  const notification = await prisma.adminNotification.create({
    data: {
      type,
      title,
      message,
      referenceType,
      referenceId,
    },
  });
  return notification;
};

export const getNotificationsForAdmin = async (_adminId: string) => {
  const notifications = await prisma.adminNotification.findMany({
    orderBy: { createdAt: 'desc' },
  });

  return notifications.map((n) => ({
    id: n.id,
    type: n.type,
    title: n.title,
    message: n.message,
    referenceType: n.referenceType,
    referenceId: n.referenceId,
    createdAt: n.createdAt,
    isRead: n.readAt != null,
  }));
};

export const markNotificationAsRead = async (
  adminId: string,
  notificationId: string
) => {
  return prisma.adminNotification.update({
    where: { id: notificationId },
    data: {
      readAt: new Date(),
      readByAdminId: adminId,
    },
  });
};
