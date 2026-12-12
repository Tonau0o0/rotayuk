import { loadSchema } from "@/lib/validation/schemas";
import { apiHandler, json, parseBody } from "@/server/http";
import { getLoad, updateDraft } from "@/server/services/load-service";
import { requireApiUser } from "@/server/session";

type Ctx = RouteContext<"/api/loads/[id]">;

export const GET = apiHandler<Ctx>(async (_request, ctx) => {
  const user = await requireApiUser();
  return json(await getLoad(user, (await ctx.params).id));
});

export const PATCH = apiHandler<Ctx>(async (request, ctx) => {
  const user = await requireApiUser(["SHIPPER"]);
  const { id } = await ctx.params;
  return json(await updateDraft(user.id, id, await parseBody(request, loadSchema)));
});
