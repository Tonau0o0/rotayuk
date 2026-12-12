import { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/db";
import { addRatingToAverage, resolveReviewTarget } from "@/lib/domain/review";
import type { CreateReviewInput } from "@/lib/validation/schemas";
import type { Actor } from "../actor";
import { conflict, forbidden, notFound } from "../errors";
import { TX_OPTIONS } from "./db-types";
import { lockUser } from "./locks";
import { notify } from "./notification-service";

export interface ReviewDto {
  id: string;
  bookingId: string;
  targetId: string;
  rating: number;
  comment: string | null;
}

/**
 * The shipper of a delivered booking rates the carrier once (one-way reviews).
 * The carrier's rating average is updated in the same transaction under a row lock.
 */
export async function createReview(actor: Actor, input: CreateReviewInput): Promise<ReviewDto> {
  if (actor.role !== "SHIPPER") throw forbidden("Sadece yük sahipleri taşıyıcıyı puanlayabilir.");
  try {
    return await prisma.$transaction(async (tx) => {
      const booking = await tx.booking.findUnique({
        where: { id: input.bookingId },
        include: { listing: { select: { carrierId: true, originCity: true, destinationCity: true } } },
      });
      if (!booking) throw notFound("Rezervasyon bulunamadı.");
      if (booking.shipperId !== actor.id) throw notFound("Rezervasyon bulunamadı.");

      const targetId = resolveReviewTarget({
        bookingStatus: booking.status,
        shipperId: booking.shipperId,
        carrierId: booking.listing.carrierId,
        authorId: actor.id,
      });

      const review = await tx.review.create({
        data: {
          bookingId: booking.id,
          authorId: actor.id,
          targetId,
          rating: input.rating,
          comment: input.comment ?? null,
        },
      });

      await lockUser(tx, targetId);
      const target = await tx.user.findUniqueOrThrow({
        where: { id: targetId },
        select: { ratingAvg: true, ratingCount: true },
      });
      await tx.user.update({
        where: { id: targetId },
        data: addRatingToAverage(target.ratingAvg, target.ratingCount, input.rating),
      });

      await notify(tx, {
        userId: targetId,
        type: "REVIEW_RECEIVED",
        message: `${booking.listing.originCity} → ${booking.listing.destinationCity} seferi için ${input.rating}/5 puan aldınız.`,
        link: `/carriers/${targetId}`,
      });

      return {
        id: review.id,
        bookingId: review.bookingId,
        targetId: review.targetId,
        rating: review.rating,
        comment: review.comment,
      };
    }, TX_OPTIONS);
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      throw conflict("Bu rezervasyonu zaten puanladınız.");
    }
    throw error;
  }
}
