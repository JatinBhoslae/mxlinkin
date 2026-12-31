import { NotificationType } from "@prisma/client";
import { prisma } from "@/lib/prisma";

interface CreateNotificationParams {
  recipientId: string;
  type: NotificationType;
  actorId?: string;
  message: string;
  metadata?: Record<string, any>;
}

/**
 * Creates a notification for a user
 */
export async function createNotification({
  recipientId,
  type,
  actorId,
  message,
  metadata,
}: CreateNotificationParams) {
  try {
    const notification = await prisma.notification.create({
      data: {
        userId: recipientId,
        type,
        data: {
          message,
          metadata: metadata || {},
          ...(actorId && { actorId }),
        },
      },
    });

    return notification;
  } catch (error) {
    console.error("Error creating notification:", error);
    throw error;
  }
}

/**
 * Gets notifications for a user
 */
export async function getNotifications(
  userId: string,
  limit: number = 20,
  offset: number = 0
) {
  try {
    const notifications = await prisma.notification.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      take: limit,
      skip: offset,
    });

    const total = await prisma.notification.count({
      where: { userId },
    });

    return { notifications, total };
  } catch (error) {
    console.error("Error getting notifications:", error);
    throw error;
  }
}

/**
 * Marks a notification as read
 */
export async function markNotificationAsRead(notificationId: string) {
  try {
    const notification = await prisma.notification.update({
      where: { id: notificationId },
      data: { read: true },
    });

    return notification;
  } catch (error) {
    console.error("Error marking notification as read:", error);
    throw error;
  }
}

/**
 * Marks all notifications as read for a user
 */
export async function markAllNotificationsAsRead(userId: string) {
  try {
    await prisma.notification.updateMany({
      where: { userId },
      data: { read: true },
    });
  } catch (error) {
    console.error("Error marking all notifications as read:", error);
    throw error;
  }
}

/**
 * Deletes a notification
 */
export async function deleteNotification(notificationId: string) {
  try {
    await prisma.notification.delete({
      where: { id: notificationId },
    });
  } catch (error) {
    console.error("Error deleting notification:", error);
    throw error;
  }
}
