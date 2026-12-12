import { DomainError } from "@/lib/domain/errors";
import { canReview, nextAverage } from "@/lib/domain/review";
import { prisma } from "@/lib/db";
import type { ReviewInput } from "@/lib/validation/schemas";
import type { Actor } from "../actor";
import { lockUser, TX_OPTIONS } from "./db-types";
import { notify } from "./notification-service";
import { completeIfDue, lockShipment } from "./shipment-service";

/** FR-11 / BR-05: puan, ortalama ve (A-01) tamamlanma aynı işlemde güncellenir. */
export async function createReview(actor: Actor, shipmentId: string, input: ReviewInput, now = new Date()) {
  return prisma.$transaction(async (tx) => {
    const shipment = await lockShipment(tx, shipmentId);
    const reviews = await tx.review.findMany({ where: { shipmentId }, select: { authorId: true } });
    const decision = canReview({
      status: shipment.load.status,
      isParty: actor.id === shipment.shipperId || actor.id === shipment.carrierId,
      alreadyReviewed: reviews.some((r) => r.authorId === actor.id),
    });
    if (!decision.allowed) throw new DomainError(decision.code, decision.reason);

    const targetId = actor.id === shipment.shipperId ? shipment.carrierId : shipment.shipperId;
    const review = await tx.review.create({
      data: { shipmentId, authorId: actor.id, targetId, rating: input.rating, comment: input.comment ?? null },
    });
    await lockUser(tx, targetId);
    const target = await tx.user.findUniqueOrThrow({ where: { id: targetId } });
    const { average, count } = nextAverage(target.ratingAvg, target.ratingCount, input.rating);
    await tx.user.update({ where: { id: targetId }, data: { ratingAvg: average, ratingCount: count } });
    const completed = await completeIfDue(tx, shipment, reviews.length + 1, now);
    await notify(tx, {
      userId: targetId,
      type: "REVIEW_RECEIVED",
      message: `#${shipment.load.listingNo} numaralı sevkiyat için ${input.rating} puan aldınız.`,
      link: `/shipments/${shipmentId}`,
    });
    return { id: review.id, rating: review.rating, targetRatingAvg: average, completed };
  }, TX_OPTIONS);
}
