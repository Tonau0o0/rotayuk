import { offerSchema } from "@/lib/validation/schemas";
import { apiHandler, json, parseBody } from "@/server/http";
import { createOffer, listOffers } from "@/server/services/offer-service";
import { requireApiUser } from "@/server/session";

export const GET = apiHandler(async () => {
  const user = await requireApiUser(["SHIPPER", "CARRIER"]);
  return json(await listOffers(user.id));
});

export const POST = apiHandler(async (request) => {
  const user = await requireApiUser(["SHIPPER", "CARRIER"]);
  return json(await createOffer(user, await parseBody(request, offerSchema)), 201);
});
