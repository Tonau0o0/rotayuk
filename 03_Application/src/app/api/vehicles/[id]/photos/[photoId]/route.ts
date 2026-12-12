import { z } from "zod";
import { apiHandler, json, parseBody } from "@/server/http";
import { requireApiUser } from "@/server/session";
import { deleteVehiclePhoto, setVehicleCoverPhoto } from "@/server/services/vehicle-photo-service";

type Ctx = RouteContext<"/api/vehicles/[id]/photos/[photoId]">;

const setCoverSchema = z.object({ isCover: z.literal(true, { error: "Geçersiz işlem." }) });

/** PATCH /api/vehicles/:id/photos/:photoId — { isCover: true } makes it the cover photo. */
export const PATCH = apiHandler<Ctx>(async (request, ctx) => {
  const user = await requireApiUser(["CARRIER"]);
  const { id, photoId } = await ctx.params;
  await parseBody(request, setCoverSchema);
  return json(await setVehicleCoverPhoto(user, id, photoId));
});

/** DELETE /api/vehicles/:id/photos/:photoId — owner only. */
export const DELETE = apiHandler<Ctx>(async (_request, ctx) => {
  const user = await requireApiUser(["CARRIER"]);
  const { id, photoId } = await ctx.params;
  return json(await deleteVehiclePhoto(user, id, photoId));
});
