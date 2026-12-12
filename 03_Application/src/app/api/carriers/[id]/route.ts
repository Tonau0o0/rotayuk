import { apiHandler, json } from "@/server/http";
import { notFound } from "@/server/errors";
import { getCurrentUser } from "@/server/session";
import { getCarrierProfile } from "@/server/services/carrier-profile-service";

/**
 * GET /api/carriers/:id — public carrier profile.
 * Contact details are included only for the carrier, admins and shippers
 * with an approved booking with this carrier.
 */
export const GET = apiHandler<RouteContext<"/api/carriers/[id]">>(async (_request, ctx) => {
  const { id } = await ctx.params;
  const profile = await getCarrierProfile(id, await getCurrentUser());
  if (!profile) throw notFound("Taşıyıcı bulunamadı.");
  return json(profile);
});
