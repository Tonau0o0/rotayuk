import { MAX_IMAGE_BYTES } from "@/lib/uploads";
import { apiHandler, json, readUploadedFile } from "@/server/http";
import { requireApiUser } from "@/server/session";
import { addVehiclePhoto } from "@/server/services/vehicle-photo-service";

/**
 * POST /api/vehicles/:id/photos — multipart field `file` (JPEG/PNG/WebP, ≤ 5 MB).
 * Re-encoded to WebP (≤ 1600 px, metadata stripped). Max 5 photos; the first one becomes the cover.
 */
export const POST = apiHandler<RouteContext<"/api/vehicles/[id]/photos">>(async (request, ctx) => {
  const user = await requireApiUser(["CARRIER"]);
  const { id } = await ctx.params;
  const file = await readUploadedFile(request, MAX_IMAGE_BYTES);
  return json(await addVehiclePhoto(user, id, file), 201);
});
