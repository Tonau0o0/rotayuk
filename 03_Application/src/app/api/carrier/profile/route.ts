import { apiHandler, json, parseBody } from "@/server/http";
import { requireApiUser } from "@/server/session";
import { updateCarrierProfile } from "@/server/services/carrier-profile-service";
import { updateCarrierProfileSchema } from "@/lib/validation/schemas";

/** PATCH /api/carrier/profile — name, company name, city, bio (≤ 500). */
export const PATCH = apiHandler(async (request) => {
  const user = await requireApiUser(["CARRIER"]);
  const input = await parseBody(request, updateCarrierProfileSchema);
  return json(await updateCarrierProfile(user, input));
});
