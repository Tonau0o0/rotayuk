import { apiHandler, json } from "@/server/http";
import { requireApiUser } from "@/server/session";
import { cancelBooking } from "@/server/services/booking-service";

/** POST /api/bookings/:id/cancel — shipper, carrier (approved only) or admin. Releases capacity if approved. */
export const POST = apiHandler<RouteContext<"/api/bookings/[id]/cancel">>(async (_request, ctx) => {
  const user = await requireApiUser();
  const { id } = await ctx.params;
  return json(await cancelBooking(user, id));
});
