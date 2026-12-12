import { apiHandler, json } from "@/server/http";
import { renewDeliveryCode } from "@/server/services/shipment-service";
import { requireApiUser } from "@/server/session";

/** CR-01: kilitlenen teslim kodunu yeniler. Kod yanıtta dönmez; yük sahibi sevkiyat sayfasında görür. */
export const POST = apiHandler<RouteContext<"/api/shipments/[id]/code">>(async (_request, ctx) => {
  const user = await requireApiUser(["SHIPPER"]);
  await renewDeliveryCode(user, (await ctx.params).id);
  return json({ renewed: true });
});
