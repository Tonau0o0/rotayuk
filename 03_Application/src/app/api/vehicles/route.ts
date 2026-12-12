import { apiHandler, json, parseBody } from "@/server/http";
import { requireApiUser } from "@/server/session";
import { createVehicle, listVehicles } from "@/server/services/vehicle-service";
import { createVehicleSchema } from "@/lib/validation/schemas";

/** GET /api/vehicles — the signed-in carrier's vehicles. */
export const GET = apiHandler(async () => {
  const user = await requireApiUser(["CARRIER"]);
  return json(await listVehicles(user.id));
});

/** POST /api/vehicles — add a vehicle. */
export const POST = apiHandler(async (request) => {
  const user = await requireApiUser(["CARRIER"]);
  const input = await parseBody(request, createVehicleSchema);
  return json(await createVehicle(user, input), 201);
});
