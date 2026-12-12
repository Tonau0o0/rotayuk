import { apiHandler, json, parseBody } from "@/server/http";
import { requireApiUser } from "@/server/session";
import { setUserActive } from "@/server/services/admin-service";
import { adminUpdateUserSchema } from "@/lib/validation/schemas";

/** PATCH /api/admin/users/:id — body: { isActive: boolean } */
export const PATCH = apiHandler<RouteContext<"/api/admin/users/[id]">>(async (request, ctx) => {
  const admin = await requireApiUser(["ADMIN"]);
  const { id } = await ctx.params;
  const { isActive } = await parseBody(request, adminUpdateUserSchema);
  return json(await setUserActive(admin, id, isActive));
});
