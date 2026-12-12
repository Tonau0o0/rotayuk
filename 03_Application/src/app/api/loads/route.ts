import { listingFilterSchema, loadSchema } from "@/lib/validation/schemas";
import { apiHandler, json, parseBody, parseQuery } from "@/server/http";
import { createLoad, searchLoads } from "@/server/services/load-service";
import { requireApiUser } from "@/server/session";

export const GET = apiHandler(async (request) => {
  await requireApiUser();
  return json(await searchLoads(parseQuery(request, listingFilterSchema)));
});

export const POST = apiHandler(async (request) => {
  const user = await requireApiUser(["SHIPPER"]);
  return json(await createLoad(user.id, await parseBody(request, loadSchema)), 201);
});
