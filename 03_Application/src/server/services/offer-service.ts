import type { LoadListing, Offer, Vehicle } from "@/generated/prisma/client";
import { generateDeliveryCode } from "@/lib/domain/delivery-code";
import { DomainError } from "@/lib/domain/errors";
import { transition } from "@/lib/domain/shipment-state";
import { ACTIVE_SHIPMENT_STATUSES, checkVehicleEligibility } from "@/lib/domain/vehicle-eligibility";
import { prisma } from "@/lib/db";
import type { OfferInput } from "@/lib/validation/schemas";
import type { Actor } from "../actor";
import { toOfferDto, userSummarySelect, type OfferDto } from "../dto";
import { forbidden, notFound } from "../errors";
import { incompatibilities } from "./compatibility";
import { lockLoad, lockVehicle, lockVehicleListing, TX_OPTIONS, type Tx } from "./db-types";
import { notify } from "./notification-service";

const include = {
  load: true,
  vehicle: true,
  carrier: { select: userSummarySelect },
  shipper: { select: userSummarySelect },
  shipment: { select: { id: true } },
} as const;

/** BR-02: teklif oluşturulurken ve kabul edilirken çalışır; tüm gerekçeleri istemciye bildirir. */
function assertCompatible(load: LoadListing, vehicle: Vehicle): void {
  const reasons = incompatibilities(load, vehicle);
  if (reasons.length > 0) throw new DomainError("INCOMPATIBLE", reasons.map((i) => i.message).join(" "), { reasons });
}

/** CR-02: doğrulanmamış araç hiçbir aşamada, meşgul araç kabulde kullanılamaz. Kabulde araç satırı kilitli olmalıdır. */
async function assertEligible(tx: Tx, vehicle: Vehicle, stage: "OFFER" | "ACCEPT"): Promise<void> {
  const active = await tx.shipment.count({ where: { vehicleId: vehicle.id, load: { status: { in: [...ACTIVE_SHIPMENT_STATUSES] } } } });
  const decision = checkVehicleEligibility({ stage, verification: vehicle.verificationStatus, hasActiveShipment: active > 0 });
  if (!decision.allowed) throw new DomainError(decision.code, decision.reason);
}

function assertNotExpired(load: LoadListing, now: Date): void {
  if (load.loadingAt <= now) throw new DomainError("LISTING_NOT_AVAILABLE", "İlanın yükleme tarihi geçmiş.");
}

function assertPending(offer: Offer): void {
  if (offer.status !== "PENDING") throw new DomainError("OFFER_NOT_PENDING", "Teklif artık beklemede değil.");
}

const isCarrierOffer = (offer: Offer) => offer.direction === "CARRIER_OFFER";
const senderOf = (offer: Offer) => (isCarrierOffer(offer) ? offer.carrierId : offer.shipperId);
/** Teklifi onaylayacak karşı taraf */
const recipientOf = (offer: Offer) => (isCarrierOffer(offer) ? offer.shipperId : offer.carrierId);

async function resolveTarget(tx: Tx, actor: Actor, input: OfferInput): Promise<{ vehicle: Vehicle; vehicleListingId: string | null }> {
  if (input.direction === "CARRIER_OFFER") {
    const vehicle = await tx.vehicle.findFirst({ where: { id: input.vehicleId, carrierId: actor.id } });
    if (!vehicle) throw notFound("Araç bulunamadı.");
    return { vehicle, vehicleListingId: null };
  }
  const listing = await tx.vehicleListing.findUnique({ where: { id: input.vehicleListingId }, include: { vehicle: true } });
  if (!listing) throw notFound("Boş araç ilanı bulunamadı.");
  if (listing.status !== "ACTIVE") throw new DomainError("LISTING_NOT_AVAILABLE", "Boş araç ilanı artık yayında değil.");
  return { vehicle: listing.vehicle, vehicleListingId: listing.id };
}

export async function createOffer(actor: Actor, input: OfferInput, now = new Date()): Promise<OfferDto> {
  if (actor.role !== (input.direction === "CARRIER_OFFER" ? "CARRIER" : "SHIPPER")) throw forbidden();

  return prisma.$transaction(async (tx) => {
    await lockLoad(tx, input.loadId);
    const load = await tx.loadListing.findUniqueOrThrow({ where: { id: input.loadId } });
    if (input.direction === "SHIPPER_REQUEST" && load.shipperId !== actor.id) {
      throw forbidden("Yalnızca kendi yük ilanınızla talep gönderebilirsiniz.");
    }
    const status = transition(load.status, "OFFER_RECEIVED");
    assertNotExpired(load, now);
    const { vehicle, vehicleListingId } = await resolveTarget(tx, actor, input);
    await assertEligible(tx, vehicle, "OFFER");
    assertCompatible(load, vehicle);
    const duplicate = await tx.offer.findFirst({ where: { loadId: load.id, vehicleId: vehicle.id, status: "PENDING" }, select: { id: true } });
    if (duplicate) throw new DomainError("OFFER_DUPLICATE", "Bu ilan ve araç için bekleyen bir teklif zaten var.");

    const offer = await tx.offer.create({
      data: {
        direction: input.direction,
        loadId: load.id,
        vehicleId: vehicle.id,
        vehicleListingId,
        carrierId: vehicle.carrierId,
        shipperId: load.shipperId,
      },
      include,
    });
    await tx.loadListing.update({ where: { id: load.id }, data: { status } });
    await notify(tx, {
      userId: recipientOf(offer),
      type: "OFFER_RECEIVED",
      message: `#${load.listingNo} ${load.originCity} → ${load.destinationCity} yükü için yeni ${isCarrierOffer(offer) ? "teklif" : "talep"} var.`,
      link: "/offers",
    });
    return toOfferDto(offer);
  }, TX_OPTIONS);
}

/** Teklifi yük ilanı kilidi altında yeniden okur; yarış durumunda güncel durum görülür. */
async function lockOffer(tx: Tx, offerId: string) {
  const ref = await tx.offer.findUnique({ where: { id: offerId }, select: { loadId: true } });
  if (!ref) throw notFound("Teklif bulunamadı.");
  await lockLoad(tx, ref.loadId);
  return tx.offer.findUniqueOrThrow({ where: { id: offerId }, include });
}

/** Talep bir boş araç ilanına geldiyse ilanı yayından kaldırır; ilan başkasıyla eşleşmişse reddeder. */
async function claimVehicleListing(tx: Tx, vehicleListingId: string | null): Promise<void> {
  if (!vehicleListingId) return;
  await lockVehicleListing(tx, vehicleListingId);
  const { count } = await tx.vehicleListing.updateMany({ where: { id: vehicleListingId, status: "ACTIVE" }, data: { status: "MATCHED" } });
  if (count === 0) throw new DomainError("LISTING_NOT_AVAILABLE", "Boş araç ilanı artık yayında değil.");
}

async function rejectCompetingOffers(tx: Tx, accepted: Offer & { load: LoadListing }): Promise<void> {
  const where = { loadId: accepted.loadId, status: "PENDING", id: { not: accepted.id } } as const;
  const others = await tx.offer.findMany({ where });
  await tx.offer.updateMany({ where, data: { status: "REJECTED" } });
  await notify(tx, others.map((o) => ({
    userId: senderOf(o),
    type: "OFFER_REJECTED" as const,
    message: `#${accepted.load.listingNo} numaralı yük başka bir teklifle eşleşti.`,
    link: "/offers",
  })));
}

export async function acceptOffer(actor: Actor, offerId: string, now = new Date()): Promise<OfferDto> {
  const accepted = await prisma.$transaction(async (tx) => {
    const offer = await lockOffer(tx, offerId);
    if (recipientOf(offer) !== actor.id) throw forbidden();
    assertPending(offer);
    const status = transition(offer.load.status, "OFFER_ACCEPTED");
    assertNotExpired(offer.load, now);
    await lockVehicle(tx, offer.vehicleId); // BUG-02: araç bu sırada değiştirilemez
    const vehicle = await tx.vehicle.findUniqueOrThrow({ where: { id: offer.vehicleId } }); // kilit altındaki güncel araç
    await assertEligible(tx, vehicle, "ACCEPT");
    assertCompatible(offer.load, vehicle);
    await claimVehicleListing(tx, offer.vehicleListingId);
    await rejectCompetingOffers(tx, offer);

    await tx.offer.update({ where: { id: offerId }, data: { status: "ACCEPTED" } });
    await tx.loadListing.update({ where: { id: offer.loadId }, data: { status } });
    const shipment = await tx.shipment.create({
      data: {
        loadId: offer.loadId,
        offerId,
        shipperId: offer.shipperId,
        carrierId: offer.carrierId,
        vehicleId: offer.vehicleId,
        deliveryCode: generateDeliveryCode(),
        matchedAt: now,
      },
      select: { id: true },
    });
    await notify(tx, {
      userId: senderOf(offer),
      type: "OFFER_ACCEPTED",
      message: `#${offer.load.listingNo} numaralı yük için teklifiniz kabul edildi.`,
      link: `/shipments/${shipment.id}`,
    });
    return { ...offer, vehicle, status: "ACCEPTED" as const, shipment };
  }, TX_OPTIONS);

  if (accepted.vehicleListingId) await rejectListingRequests(accepted.vehicleListingId);
  return toOfferDto(accepted);
}

/** UC-02 E2: bekleyen teklif kalmadıysa ilan yeniden açılır. */
async function reopenIfNoOffers(tx: Tx, load: LoadListing): Promise<void> {
  const pending = await tx.offer.count({ where: { loadId: load.id, status: "PENDING" } });
  if (pending > 0) return;
  await tx.loadListing.update({ where: { id: load.id }, data: { status: transition(load.status, "OFFERS_CLEARED") } });
}

async function closeOffer(offerId: string, status: "REJECTED" | "WITHDRAWN", authorize: (offer: Offer) => boolean): Promise<OfferDto> {
  return prisma.$transaction(async (tx) => {
    const offer = await lockOffer(tx, offerId);
    if (!authorize(offer)) throw forbidden();
    assertPending(offer);
    await tx.offer.update({ where: { id: offerId }, data: { status } });
    await reopenIfNoOffers(tx, offer.load);
    if (status === "REJECTED") {
      await notify(tx, {
        userId: senderOf(offer),
        type: "OFFER_REJECTED",
        message: `#${offer.load.listingNo} numaralı yük için teklifiniz reddedildi.`,
        link: "/offers",
      });
    }
    return toOfferDto({ ...offer, status });
  }, TX_OPTIONS);
}

export const rejectOffer = (actor: Actor, offerId: string) => closeOffer(offerId, "REJECTED", (o) => recipientOf(o) === actor.id);

/** A-06: teklif kabul edilene kadar sahibi geri çekebilir. */
export const withdrawOffer = (actor: Actor, offerId: string) => closeOffer(offerId, "WITHDRAWN", (o) => senderOf(o) === actor.id);

/**
 * Yayından kalkan boş araç ilanına gelen diğer talepleri kapatır. Her talep farklı bir yük ilanını
 * kilitlediği için ayrı işlemlerde yürütülür (kilit sırası korunur).
 */
export async function rejectListingRequests(vehicleListingId: string): Promise<void> {
  const pending = await prisma.offer.findMany({ where: { vehicleListingId, status: "PENDING" }, select: { id: true } });
  for (const { id } of pending) {
    try {
      await closeOffer(id, "REJECTED", () => true);
    } catch (error) {
      // Talep bu arada geri çekilmiş veya sonuçlanmış olabilir.
      if (!(error instanceof DomainError && error.code === "OFFER_NOT_PENDING")) throw error;
    }
  }
}

export async function listOffers(userId: string): Promise<(OfferDto & { incoming: boolean })[]> {
  const rows = await prisma.offer.findMany({
    where: { OR: [{ carrierId: userId }, { shipperId: userId }] },
    include,
    orderBy: { createdAt: "desc" },
    take: 100,
  });
  return rows.map((o) => ({ ...toOfferDto(o), incoming: recipientOf(o) === userId }));
}
