import { apiHandler, json, parseBody } from "@/server/http";
import { registerUser } from "@/server/services/user-service";
import { registerSchema } from "@/lib/validation/schemas";

/** POST /api/register — creates a CARRIER or SHIPPER account. */
export const POST = apiHandler(async (request) => {
  const input = await parseBody(request, registerSchema);
  const user = await registerUser(input);
  return json(user, 201);
});
