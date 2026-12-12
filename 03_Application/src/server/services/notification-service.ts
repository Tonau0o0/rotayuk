import type { NotificationType } from "@/generated/prisma/client";
import { prisma } from "@/lib/db";
import { toNotificationDto, type NotificationDto } from "../dto";
import type { Db } from "./db-types";

export interface NotifyInput {
  userId: string;
  type: NotificationType;
  message: string;
  link?: string;
}

/** Creates notifications; pass a transaction client to make them atomic with the change. */
export async function notify(db: Db, input: NotifyInput | NotifyInput[]): Promise<void> {
  const items = Array.isArray(input) ? input : [input];
  if (items.length === 0) return;
  await db.notification.createMany({
    data: items.map((n) => ({ userId: n.userId, type: n.type, message: n.message, link: n.link ?? null })),
  });
}

export async function listNotifications(userId: string, limit = 50): Promise<NotificationDto[]> {
  const rows = await prisma.notification.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
    take: limit,
  });
  return rows.map(toNotificationDto);
}

export function countUnread(userId: string): Promise<number> {
  return prisma.notification.count({ where: { userId, isRead: false } });
}

export async function markAllRead(userId: string): Promise<number> {
  const { count } = await prisma.notification.updateMany({
    where: { userId, isRead: false },
    data: { isRead: true },
  });
  return count;
}
