import { canCancel } from "@/lib/domain/cancellation";
import { DomainError } from "@/lib/domain/errors";
import { transition } from "@/lib/domain/shipment-state";
import { prisma } from "@/lib/db";
import type { ListingFilter, LoadInput } from "@/lib/validation/schemas";
import type { Actor } from "../actor";
import { toLoadDto, userSummarySelect, type LoadDto } from "../dto";
import { conflict, forbidden, notFound } from "../errors";
import { lockLoad, TX_OPTIONS } from "./db-types";
import { loadWhere, PAGE_SIZE, toPage, type Page } from "./listing-filter";
import { notify } from "./notification-service";

const include = { shipper: { select: userSummarySelect } } as const;

/** `draft` yalnız başlangıç durumunu belirler, kaydedilmez. */
function toData({ draft, ...data }: LoadInput) {
  return { ...data, status: draft ? ("TASLAK" as const) : transition("TASLAK", "PUBLISH") };
}

export async function createLoad(shipperId: string, input: LoadInput): Promise<LoadDto> {
  return toLoadDto(await prisma.loadListing.create({ data: { ...toData(input), shipperId }, include }));
}

async function ownLoad(shipperId: string, id: string) {
  const load = await prisma.loadListing.findUnique({ where: { id } });
  if (!load || load.shipperId !== shipperId) throw notFound("Yük ilanı bulunamadı.");
  return load;
}

/** UC-01 A1: taslak düzenlenir; `draft: false` gönderilirse yayınlanır. */
export async function updateDraft(shipperId: string, id: string, input: LoadInput): Promise<LoadDto> {
  const load = await ownLoad(shipperId, id);
  if (load.status !== "TASLAK") throw conflict("Yalnızca taslak ilanlar düzenlenebilir.");
  return toLoadDto(await prisma.loadListing.update({ where: { id }, data: toData(input), include }));
}

export async function publishLoad(shipperId: string, id: string, now = new Date()): Promise<LoadDto> {
  const load = await ownLoad(shipperId, id);
  const status = transition(load.status, "PUBLISH");
  if (load.loadingAt <= now) throw new DomainError("LISTING_NOT_AVAILABLE", "Yükleme tarihi geçmiş; tarihi güncelleyin.");
  return toLoadDto(await prisma.loadListing.update({ where: { id }, data: { status }, include }));
}

/** Eşleşmemiş ilanın iptali. Eşleşmiş sevkiyatın iptali shipment-service içindedir. */
export async function cancelLoad(shipperId: string, id: string): Promise<void> {
  await prisma.$transaction(async (tx) => {
    await lockLoad(tx, id);
    const load = await tx.loadListing.findUniqueOrThrow({ where: { id }, include: { offers: { where: { status: "PENDING" } } } });
    if (load.shipperId !== shipperId) throw forbidden();
    if (load.status !== "ILAN_ACIK" && load.status !== "TEKLIF_BEKLIYOR") {
      throw new DomainError("CANCEL_NOT_ALLOWED", "Yalnızca eşleşmemiş ilanlar buradan iptal edilebilir.");
    }
    const decision = canCancel(load.status, 0, "PARTY");
    if (!decision.allowed) throw new DomainError("CANCEL_NOT_ALLOWED", decision.reason);
    await tx.offer.updateMany({ where: { loadId: id, status: "PENDING" }, data: { status: "REJECTED" } });
    await tx.loadListing.update({ where: { id }, data: { status: transition(load.status, "CANCEL") } });
    await notify(tx, load.offers.map((o) => ({
      userId: o.carrierId,
      type: "OFFER_REJECTED" as const,
      message: `#${load.listingNo} numaralı yük ilanı iptal edildi.`,
      link: "/offers",
    })));
  }, TX_OPTIONS);
}

export async function searchLoads(filter: ListingFilter, now = new Date()): Promise<Page<LoadDto>> {
  const where = loadWhere(filter, now);
  const [rows, total] = await Promise.all([
    prisma.loadListing.findMany({
      where,
      include,
      orderBy: [{ loadingAt: "asc" }, { id: "asc" }],
      skip: (filter.page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
    }),
    prisma.loadListing.count({ where }),
  ]);
  return toPage(rows.map(toLoadDto), total, filter.page);
}

/** Taslaklar yalnız sahibine, sevkiyat bağlantısı yalnız taraflara ve yöneticiye görünür. */
export async function getLoad(actor: Actor, id: string): Promise<LoadDto & { shipmentId: string | null }> {
  const load = await prisma.loadListing.findUnique({ where: { id }, include: { ...include, shipment: true } });
  if (!load || (load.status === "TASLAK" && load.shipperId !== actor.id)) throw notFound("Yük ilanı bulunamadı.");
  const isParty = actor.role === "ADMIN" || actor.id === load.shipperId || actor.id === load.shipment?.carrierId;
  return { ...toLoadDto(load), shipmentId: isParty ? (load.shipment?.id ?? null) : null };
}

export async function listOwnLoads(shipperId: string) {
  const rows = await prisma.loadListing.findMany({
    where: { shipperId },
    include: { ...include, shipment: { select: { id: true } }, _count: { select: { offers: { where: { status: "PENDING" } } } } },
    orderBy: { createdAt: "desc" },
    take: 100,
  });
  return rows.map((r) => ({ ...toLoadDto(r), shipmentId: r.shipment?.id ?? null, pendingOffers: r._count.offers }));
}
