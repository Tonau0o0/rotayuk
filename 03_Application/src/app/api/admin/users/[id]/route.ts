import { adminUpdateUserSchema } from "@/lib/validation/schemas";
import { apiHandler, json, parseBody } from "@/server/http";
import { setUserActive } from "@/server/services/admin-service";
import { requireApiUser } from "@/server/session";

export const PATCH = apiHandler<RouteContext<"/api/admin/users/[id]">>(async (request, ctx) => {
  const admin = await requireApiUser(["ADMIN"]);
  const { isActive } = await parseBody(request, adminUpdateUserSchema);
  return json(await setUserActive(admin, (await ctx.params).id, isActive));
});
