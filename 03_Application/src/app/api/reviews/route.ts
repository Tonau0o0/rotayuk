import { apiHandler, json, parseBody } from "@/server/http";
import { requireApiUser } from "@/server/session";
import { createReview } from "@/server/services/review-service";
import { createReviewSchema } from "@/lib/validation/schemas";

/** POST /api/reviews — shipper rates the carrier of a delivered booking (1–5); one-way. */
export const POST = apiHandler(async (request) => {
  const user = await requireApiUser(["SHIPPER"]);
  const input = await parseBody(request, createReviewSchema);
  return json(await createReview(user, input), 201);
});
