import type { LoadListing, Shipment } from "@/generated/prisma/client";
import { canCancel, minutesUntil } from "@/lib/domain/cancellation";
import { renewCode, verifyDeliveryCode, type CodeCheck } from "@/lib/domain/delivery-code";
import { DomainError } from "@/lib/domain/errors";
import { locationAccess } from "@/lib/domain/location-access";
import { shouldComplete, transition } from "@/lib/domain/shipment-state";
import type { LatLng } from "@/lib/domain/types";
import { prisma } from "@/lib/db";
import { DELAY_REASON_LABELS } from "@/lib/labels";
import type { DelayInput } from "@/lib/validation/schemas";
import type { Actor } from "../actor";
import { toLocationDto, toShipmentDto, userSummarySelect, type LocationDto, type ShipmentDto } from "../dto";
import { forbidden, unauthorized } from "../errors";
import { lockLoad, TX_OPTIONS, type Db, type Tx } from "./db-types";
import { notify } from "./notification-service";

const include = {
  load: { include: { shipper: { select: userSummarySelect } } },
  vehicle: true,
  carrier: { select: userSummarySelect },
  delays: { orderBy: { createdAt: "desc" } },
  reviews: { include: { author: { select: { name: true } } }, orderBy: { createdAt: "asc" } },
} as const;

type ShipmentWithLoad = Shipment & { load: LoadListing };

const isParty = (s: Shipment, userId: string) => s.shipperId === userId || s.carrierId === userId;
const link = (s: Shipment) => `/shipments/${s.id}`;

/** Var olmayan sevkiyat da 403 döner; böylece kimlik tahminiyle varlık bilgisi sızmaz. */
async function loadShipment(db: Db, id: string): Promise<ShipmentWithLoad> {
  const shipment = await db.shipment.findUnique({ where: { id }, include: { load: true } });
  if (!shipment) throw forbidden();
  return shipment;
}

/** Sevkiyatı yük ilanı satırını kilitleyerek okur; durum değişiklikleri sıraya girer. */
export async function lockShipment(tx: Tx, id: string): Promise<ShipmentWithLoad> {
  const { loadId } = await loadShipment(tx, id);
  await lockLoad(tx, loadId);
  return loadShipment(tx, id);
}

/** A-01: koşul sağlandıysa TESLIM_EDILDI → TAMAMLANDI. */
export async function completeIfDue(db: Db, shipment: ShipmentWithLoad, reviewCount: number, now: Date): Promise<boolean> {
  if (shipment.load.status !== "TESLIM_EDILDI" || !shipment.deliveredAt) return false;
  if (!shouldComplete(reviewCount, shipment.deliveredAt, now)) return false;
  const status = transition(shipment.load.status, "COMPLETE");
  const write = async (tx: Tx) => {
    const { count } = await tx.loadListing.updateMany({ where: { id: shipment.loadId, status: "TESLIM_EDILDI" }, data: { status } });
    // 0 satır: eşzamanlı bir çağrı tamamlamış; onun zaman damgası korunur.
    if (count === 1) await tx.shipment.update({ where: { id: shipment.id }, data: { completedAt: now } });
  };
  // createReview zaten bir işlem içindedir; okuma yolları kendi işlemini açar.
  await ("$transaction" in db ? db.$transaction(write, TX_OPTIONS) : write(db));
  return true;
}

export async function getShipment(actor: Actor, id: string, now = new Date()): Promise<ShipmentDto> {
  const read = () => prisma.shipment.findUnique({ where: { id }, include });
  let shipment = await read();
  if (!shipment || !(isParty(shipment, actor.id) || actor.role === "ADMIN")) throw forbidden();
  if (await completeIfDue(prisma, shipment, shipment.reviews.length, now)) shipment = (await read()) ?? shipment;
  return toShipmentDto(shipment, actor.id);
}

export async function listShipments(actor: Actor, now = new Date()): Promise<ShipmentDto[]> {
  const where = actor.role === "ADMIN" ? {} : { OR: [{ shipperId: actor.id }, { carrierId: actor.id }] };
  const read = () => prisma.shipment.findMany({ where, include, orderBy: { matchedAt: "desc" }, take: 100 });
  let rows = await read();
  const completed = await Promise.all(rows.map((s) => completeIfDue(prisma, s, s.reviews.length, now)));
  if (completed.includes(true)) rows = await read();
  return rows.map((s) => toShipmentDto(s, actor.id));
}

export async function startShipment(actor: Actor, id: string, now = new Date()): Promise<void> {
  await prisma.$transaction(async (tx) => {
    const shipment = await lockShipment(tx, id);
    if (shipment.carrierId !== actor.id) throw forbidden();
    const status = transition(shipment.load.status, "DEPART");
    await tx.loadListing.update({ where: { id: shipment.loadId }, data: { status } });
    await tx.shipment.update({ where: { id }, data: { departedAt: now } });
    await notify(tx, {
      userId: shipment.shipperId,
      type: "SHIPMENT_DEPARTED",
      message: `#${shipment.load.listingNo} numaralı yükünüz yola çıktı.`,
      link: link(shipment),
    });
  }, TX_OPTIONS);
}

async function applyCodeCheck(tx: Tx, shipment: ShipmentWithLoad, check: CodeCheck, now: Date): Promise<void> {
  if (check.result === "ACCEPTED") {
    const status = transition(shipment.load.status, "CODE_ACCEPTED");
    await tx.loadListing.update({ where: { id: shipment.loadId }, data: { status } });
    await tx.shipment.update({ where: { id: shipment.id }, data: { deliveredAt: now } });
    await notify(tx, {
      userId: shipment.shipperId,
      type: "SHIPMENT_DELIVERED",
      message: `#${shipment.load.listingNo} numaralı yük teslim edildi. Taşıyıcıyı değerlendirebilirsiniz.`,
      link: link(shipment),
    });
  } else if (check.result === "REJECTED") {
    await tx.shipment.update({ where: { id: shipment.id }, data: { failedCodeAttempts: check.failedAttempts } });
    if (check.nowLocked) {
      await notify(tx, {
        userId: shipment.shipperId,
        type: "DELIVERY_CODE_LOCKED",
        message: `#${shipment.load.listingNo} numaralı yükün teslim kodu 5 hatalı deneme nedeniyle kilitlendi.`,
        link: link(shipment),
      });
    }
  }
}

/** FR-10: hatalı deneme sayısı kalıcı olmalıdır; bu yüzden hata işlem tamamlandıktan sonra fırlatılır. */
export async function deliverShipment(actor: Actor, id: string, code: string, now = new Date()): Promise<void> {
  const check = await prisma.$transaction(async (tx) => {
    const shipment = await lockShipment(tx, id);
    if (shipment.carrierId !== actor.id) throw forbidden();
    transition(shipment.load.status, "CODE_REJECTED"); // yalnız YOLDA iken kod denenebilir
    const result = verifyDeliveryCode(
      { code: shipment.deliveryCode, failedAttempts: shipment.failedCodeAttempts, used: shipment.deliveredAt !== null },
      code,
    );
    await applyCodeCheck(tx, shipment, result, now);
    return result;
  }, TX_OPTIONS);

  if (check.result === "REJECTED" && !check.nowLocked) {
    throw new DomainError("INVALID_DELIVERY_CODE", `Teslim kodu hatalı. Kalan deneme hakkı: ${check.remainingAttempts}.`, {
      remainingAttempts: check.remainingAttempts,
    });
  }
  if (check.result !== "ACCEPTED") {
    throw new DomainError("DELIVERY_CODE_LOCKED", "Teslim kodu çok sayıda hatalı deneme nedeniyle kilitlendi. Yük sahibiyle iletişime geçin.");
  }
}

/** CR-01: kilitlenen kodu yalnız ilgili yük sahibi, sevkiyat yoldayken yeniler. Taşıyıcıya kod değil, yalnız bilgi gider. */
export async function renewDeliveryCode(actor: Actor, id: string): Promise<void> {
  await prisma.$transaction(async (tx) => {
    const shipment = await lockShipment(tx, id);
    if (shipment.shipperId !== actor.id) throw forbidden();
    if (shipment.load.status !== "YOLDA") throw new DomainError("CODE_RENEWAL_NOT_ALLOWED", "Teslim kodu yalnızca sevkiyat yoldayken yenilenebilir.");
    const renewal = renewCode({ code: shipment.deliveryCode, failedAttempts: shipment.failedCodeAttempts, renewals: shipment.codeRenewals });
    if (!renewal.allowed) throw new DomainError("CODE_RENEWAL_NOT_ALLOWED", renewal.reason);
    await tx.shipment.update({ where: { id }, data: { deliveryCode: renewal.code, failedCodeAttempts: 0, codeRenewals: { increment: 1 } } });
    await notify(tx, {
      userId: shipment.carrierId,
      type: "DELIVERY_CODE_RENEWED",
      message: `#${shipment.load.listingNo} numaralı yükün teslim kodu yenilendi. Yeni kodu yük sahibinden isteyin.`,
      link: link(shipment),
    });
  }, TX_OPTIONS);
}

/** BR-04: eşleşmiş veya yoldaki sevkiyatın iptali. */
export async function cancelShipment(actor: Actor, id: string, reason: string | undefined, now?: Date): Promise<void> {
  await prisma.$transaction(async (tx) => {
    const shipment = await lockShipment(tx, id);
    const at = now ?? new Date(); // BR-04: eşik, kilit beklemesinden sonraki saate göre değerlendirilir
    const isAdmin = actor.role === "ADMIN";
    if (!isAdmin && !isParty(shipment, actor.id)) throw forbidden();
    const decision = canCancel(shipment.load.status, minutesUntil(shipment.load.loadingAt, at), isAdmin ? "ADMIN" : "PARTY");
    if (!decision.allowed) throw new DomainError("CANCEL_NOT_ALLOWED", decision.reason);
    await tx.loadListing.update({ where: { id: shipment.loadId }, data: { status: transition(shipment.load.status, "CANCEL") } });
    await tx.shipment.update({ where: { id }, data: { cancelledAt: at, cancelReason: reason ?? null } });
    await notify(tx, [shipment.shipperId, shipment.carrierId].filter((userId) => userId !== actor.id).map((userId) => ({
      userId,
      type: "SHIPMENT_CANCELLED" as const,
      message: `#${shipment.load.listingNo} numaralı sevkiyat ${isAdmin ? "yönetici tarafından " : ""}iptal edildi.`,
      link: link(shipment),
    })));
  }, TX_OPTIONS);
}

/** FR-12 */
export async function reportDelay(actor: Actor, id: string, input: DelayInput): Promise<{ id: string; createdAt: string }> {
  const shipment = await loadShipment(prisma, id);
  if (shipment.carrierId !== actor.id) throw forbidden();
  if (shipment.load.status !== "YOLDA") throw new DomainError("DELAY_NOT_ALLOWED", "Gecikme yalnızca sevkiyat yoldayken bildirilebilir.");
  const report = await prisma.delayReport.create({ data: { ...input, shipmentId: id } });
  await notify(prisma, {
    userId: shipment.shipperId,
    type: "DELAY_REPORTED",
    message: `#${shipment.load.listingNo}: ${DELAY_REASON_LABELS[input.reason]} nedeniyle yaklaşık ${input.minutes} dk gecikme bekleniyor.`,
    link: link(shipment),
  });
  return { id: report.id, createdAt: report.createdAt.toISOString() };
}

/** FR-09: konum yalnız ilgili taşıyıcıdan ve yalnız YOLDA iken kabul edilir. */
export async function recordLocation(actor: Actor, id: string, point: LatLng): Promise<LocationDto> {
  const shipment = await loadShipment(prisma, id);
  if (shipment.carrierId !== actor.id) throw forbidden();
  if (shipment.load.status !== "YOLDA") throw new DomainError("INVALID_TRANSITION", "Konum yalnızca sevkiyat yoldayken paylaşılır.");
  return toLocationDto(await prisma.locationPing.create({ data: { ...point, shipmentId: id } }));
}

/** BR-06: son konum; erişim kararı tek yerde (`locationAccess`) verilir. */
export async function getLatestLocation(actor: Actor | null, id: string): Promise<LocationDto | null> {
  if (!actor) throw unauthorized();
  const shipment = await loadShipment(prisma, id);
  if (locationAccess(shipment.load.status, shipment.shipperId, actor) !== "ALLOW") throw forbidden();
  const last = await prisma.locationPing.findFirst({ where: { shipmentId: id }, orderBy: { recordedAt: "desc" } });
  return last && toLocationDto(last);
}
