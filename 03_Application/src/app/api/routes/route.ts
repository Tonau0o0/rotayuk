import { routeSchema } from "@/lib/validation/schemas";
import { apiHandler, json, parseBody } from "@/server/http";
import { planRoute } from "@/server/services/route-service";
import { requireApiUser } from "@/server/session";

export const POST = apiHandler(async (request) => {
  await requireApiUser(["CARRIER"]);
  return json(await planRoute(await parseBody(request, routeSchema)));
});
