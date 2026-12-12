import { apiHandler, json } from "@/server/http";
import { requireApiUser } from "@/server/session";
import { approveBooking } from "@/server/services/booking-service";

/** POST /api/bookings/:id/approve — transactional, row-locked approval (no overbooking). */
export const POST = apiHandler<RouteContext<"/api/bookings/[id]/approve">>(async (_request, ctx) => {
  const user = await requireApiUser(["CARRIER"]);
  const { id } = await ctx.params;
  return json(await approveBooking(user, id));
});
