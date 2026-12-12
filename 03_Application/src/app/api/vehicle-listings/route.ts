import { listingFilterSchema, vehicleListingSchema } from "@/lib/validation/schemas";
import { apiHandler, json, parseBody, parseQuery } from "@/server/http";
import { createVehicleListing, searchVehicleListings } from "@/server/services/vehicle-listing-service";
import { requireApiUser } from "@/server/session";

export const GET = apiHandler(async (request) => {
  await requireApiUser();
  return json(await searchVehicleListings(parseQuery(request, listingFilterSchema)));
});

export const POST = apiHandler(async (request) => {
  const user = await requireApiUser(["CARRIER"]);
  return json(await createVehicleListing(user.id, await parseBody(request, vehicleListingSchema)), 201);
});
