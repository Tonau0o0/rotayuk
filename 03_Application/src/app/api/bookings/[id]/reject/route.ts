import { apiHandler, json, parseOptionalBody } from "@/server/http";
import { requireApiUser } from "@/server/session";
import { rejectBooking } from "@/server/services/booking-service";
import { rejectBookingSchema } from "@/lib/validation/schemas";

/** POST /api/bookings/:id/reject — optional body: { reason?: string } */
export const POST = apiHandler<RouteContext<"/api/bookings/[id]/reject">>(async (request, ctx) => {
  const user = await requireApiUser(["CARRIER"]);
  const { id } = await ctx.params;
  const { reason } = await parseOptionalBody(request, rejectBookingSchema);
  return json(await rejectBooking(user, id, reason));
});
