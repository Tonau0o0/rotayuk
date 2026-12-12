import { apiHandler, json, parseBody, parseQuery } from "@/server/http";
import { requireApiUser } from "@/server/session";
import { createBooking, listBookings } from "@/server/services/booking-service";
import { bookingListQuerySchema, createBookingSchema } from "@/lib/validation/schemas";

/** GET /api/bookings — role-scoped (shipper: own; carrier: on own listings; admin: all). */
export const GET = apiHandler(async (request) => {
  const user = await requireApiUser();
  const filter = parseQuery(request, bookingListQuerySchema);
  return json(await listBookings(user, filter));
});

/** POST /api/bookings — shipper sends a booking request (does not reserve capacity yet). */
export const POST = apiHandler(async (request) => {
  const user = await requireApiUser(["SHIPPER"]);
  const input = await parseBody(request, createBookingSchema);
  return json(await createBooking(user, input), 201);
});
