import { apiHandler, json } from "@/server/http";
import { requireApiUser } from "@/server/session";
import { countUnread, listNotifications } from "@/server/services/notification-service";

/** GET /api/notifications — latest notifications + unread count. */
export const GET = apiHandler(async () => {
  const user = await requireApiUser();
  const [items, unread] = await Promise.all([listNotifications(user.id), countUnread(user.id)]);
  return json({ items, unread });
});
