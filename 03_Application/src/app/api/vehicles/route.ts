import { vehicleSchema } from "@/lib/validation/schemas";
import { apiHandler, json, parseBody } from "@/server/http";
import { createVehicle, listVehicles } from "@/server/services/vehicle-service";
import { requireApiUser } from "@/server/session";

export const GET = apiHandler(async () => {
  const user = await requireApiUser(["CARRIER"]);
  return json(await listVehicles(user.id));
});

export const POST = apiHandler(async (request) => {
  const user = await requireApiUser(["CARRIER"]);
  return json(await createVehicle(user.id, await parseBody(request, vehicleSchema)), 201);
});
