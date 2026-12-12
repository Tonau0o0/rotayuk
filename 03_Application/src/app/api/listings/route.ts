import { apiHandler, json, parseBody, parseQuery } from "@/server/http";
import { requireApiUser } from "@/server/session";
import { createListing, searchListings } from "@/server/services/listing-service";
import { createListingSchema, listingSearchSchema } from "@/lib/validation/schemas";

/**
 * GET /api/listings?from=&to=&date=YYYY-MM-DD&minVolume=&minWeight=&cargoType=
 * Public search; results are sorted by match score (desc).
 */
export const GET = apiHandler(async (request) => {
  const query = parseQuery(request, listingSearchSchema);
  return json(await searchListings(query));
});

/** POST /api/listings — carrier publishes empty capacity. */
export const POST = apiHandler(async (request) => {
  const user = await requireApiUser(["CARRIER"]);
  const input = await parseBody(request, createListingSchema);
  return json(await createListing(user, input), 201);
});
