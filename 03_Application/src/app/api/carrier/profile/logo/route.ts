import { MAX_IMAGE_BYTES } from "@/lib/uploads";
import { apiHandler, json, readUploadedFile } from "@/server/http";
import { requireApiUser } from "@/server/session";
import { setCarrierLogo } from "@/server/services/vehicle-photo-service";

/** POST /api/carrier/profile/logo — multipart field `file`; re-encoded to WebP ≤ 512 px. */
export const POST = apiHandler(async (request) => {
  const user = await requireApiUser(["CARRIER"]);
  const file = await readUploadedFile(request, MAX_IMAGE_BYTES);
  return json(await setCarrierLogo(user, file));
});
