import { apiHandler, json, parseBody } from "@/server/http";
import { notFound } from "@/server/errors";
import { requireApiUser } from "@/server/session";
import { getListing, updateListing } from "@/server/services/listing-service";
import { updateListingSchema } from "@/lib/validation/schemas";

type Ctx = RouteContext<"/api/listings/[id]">;

/** GET /api/listings/:id — public listing detail. */
export const GET = apiHandler<Ctx>(async (_request, ctx) => {
  const { id } = await ctx.params;
  const listing = await getListing(id);
  if (!listing) throw notFound("İlan bulunamadı.");
  return json(listing);
});

/** PATCH /api/listings/:id — owner updates price/notes or cancels/completes; admin can cancel. */
export const PATCH = apiHandler<Ctx>(async (request, ctx) => {
  const user = await requireApiUser(["CARRIER", "ADMIN"]);
  const { id } = await ctx.params;
  const input = await parseBody(request, updateListingSchema);
  return json(await updateListing(user, id, input));
});
