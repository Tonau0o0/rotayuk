import { apiHandler, json, parseBody } from "@/server/http";
import { requireApiUser } from "@/server/session";
import { updateBookingStatus } from "@/server/services/booking-service";
import { updateBookingStatusSchema } from "@/lib/validation/schemas";

/** PATCH /api/bookings/:id/status — body: { status: "LOADED" | "IN_TRANSIT" | "DELIVERED" } */
export const PATCH = apiHandler<RouteContext<"/api/bookings/[id]/status">>(async (request, ctx) => {
  const user = await requireApiUser(["CARRIER"]);
  const { id } = await ctx.params;
  const { status } = await parseBody(request, updateBookingStatusSchema);
  return json(await updateBookingStatus(user, id, status));
});
