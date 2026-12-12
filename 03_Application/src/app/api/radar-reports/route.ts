import { radarReportSchema } from "@/lib/validation/schemas";
import { apiHandler, json, parseBody } from "@/server/http";
import { reportRadar } from "@/server/services/admin-service";
import { requireApiUser } from "@/server/session";

export const POST = apiHandler(async (request) => {
  const user = await requireApiUser(["CARRIER"]);
  return json(await reportRadar(user, await parseBody(request, radarReportSchema)), 201);
});
