import { apiHandler, json } from "@/server/http";
import { requireApiUser } from "@/server/session";
import { markAllRead } from "@/server/services/notification-service";

/** POST /api/notifications/read — mark all as read. */
export const POST = apiHandler(async () => {
  const user = await requireApiUser();
  return json({ updated: await markAllRead(user.id) });
});
