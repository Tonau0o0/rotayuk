import { randomUUID } from "node:crypto";
import { vi } from "vitest";
import type { Prisma, Role } from "@/generated/prisma/client";
import { prisma } from "@/lib/db";

/**
 * Integration testleri gerçek route işleyicilerini gerçek PostgreSQL ile çalıştırır.
 * Yalnız oturum çerezinin çözülmesi taklit edilir: `actingAs` oturumdaki kullanıcıyı belirler;
 * rol ve aktiflik yine veritabanından okunur (src/server/session.ts).
 */
const session = vi.hoisted(() => ({ userId: null as string | null }));
vi.mock("@/auth", () => ({
  auth: async () => (session.userId ? { user: { id: session.userId } } : null),
}));
vi.mock("next/navigation", () => ({ redirect: vi.fn() }));

export const actingAs = (user: { id: string } | null) => {
  session.userId = user?.id ?? null;
};

export const HOUR = 60 * 60 * 1000;
export const fromNow = (ms: number) => new Date(Date.now() + ms);

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- test yardımcısı: yanıt gövdesi serbest biçimlidir
type Json = any;
type Handler = (request: Request, ctx: never) => Promise<Response>;
export interface ApiResult { status: number; body: Json; raw: string }

/** Route işleyicisini verilen kullanıcı adına çağırır. */
export async function call(
  handler: Handler,
  user: { id: string } | null,
  options: { params?: Record<string, string>; body?: unknown; query?: Record<string, string>; rawBody?: string } = {},
): Promise<ApiResult> {
  actingAs(user);
  const payload = options.rawBody ?? (options.body === undefined ? undefined : JSON.stringify(options.body));
  const url = `http://test.local/api?${new URLSearchParams(options.query)}`;
  const request = new Request(url, payload === undefined ? {} : { method: "POST", body: payload });
  const response = await handler(request, { params: Promise.resolve(options.params ?? {}) } as never);
  const raw = await response.text();
  return { status: response.status, body: JSON.parse(raw), raw };
}

export async function resetDatabase(): Promise<void> {
  await prisma.user.deleteMany();
  await prisma.radarPoint.deleteMany();
  await prisma.restStop.deleteMany();
}

export const createUser = (role: Role, over: Partial<Prisma.UserCreateInput> = {}) =>
  prisma.user.create({ data: { name: `Test ${role}`, email: `${randomUUID()}@rotayuk.test`, role, passwordHash: "x", ...over } });

let plateCounter = 1000;
export const createVehicle = (carrierId: string, over: Partial<Prisma.VehicleUncheckedCreateInput> = {}) =>
  prisma.vehicle.create({
    data: {
      carrierId, plate: `32 TST ${plateCounter++}`, bodyType: "FRIGORIFIK", maxTonnage: 22, coolingMinC: -25, coolingMaxC: 5, documentNo: "SRC12345", verificationStatus: "VERIFIED", ...over,
    },
  });

export const createLoad = (shipperId: string, over: Partial<Prisma.LoadListingUncheckedCreateInput> = {}) =>
  prisma.loadListing.create({
    data: {
      shipperId, originCity: "Isparta", destinationCity: "İstanbul", cargoType: "DONMUS_GIDA", weightTons: 15, loadingAt: fromNow(48 * HOUR),
      requiredBodyType: "FRIGORIFIK", requiresColdChain: true, requiredTempC: -18, ...over,
    },
  });

export const createOfferRow = (load: { id: string; shipperId: string }, vehicle: { id: string; carrierId: string }, over: Partial<Prisma.OfferUncheckedCreateInput> = {}) =>
  prisma.offer.create({
    data: { direction: "CARRIER_OFFER", loadId: load.id, vehicleId: vehicle.id, carrierId: vehicle.carrierId, shipperId: load.shipperId, ...over },
  });

export const DELIVERY_CODE = "123456";

/** Verilen durumda, tarafları ve teslim kodu bilinen hazır sevkiyat. */
export async function createShipment(
  status: "ESLESTI" | "YOLDA" | "TESLIM_EDILDI",
  options: { loadingAt?: Date; deliveredAt?: Date } = {},
) {
  const [shipper, carrier] = await Promise.all([createUser("SHIPPER"), createUser("CARRIER")]);
  const vehicle = await createVehicle(carrier.id);
  const load = await createLoad(shipper.id, { status, ...(options.loadingAt ? { loadingAt: options.loadingAt } : {}) });
  const offer = await createOfferRow(load, vehicle, { status: "ACCEPTED" });
  const shipment = await prisma.shipment.create({
    data: {
      loadId: load.id, offerId: offer.id, shipperId: shipper.id, carrierId: carrier.id, vehicleId: vehicle.id, deliveryCode: DELIVERY_CODE,
      deliveredAt: status === "TESLIM_EDILDI" ? (options.deliveredAt ?? new Date()) : null,
    },
  });
  return { shipper, carrier, vehicle, load, shipment, params: { id: shipment.id } };
}

export const statusOf = async (loadId: string) => (await prisma.loadListing.findUniqueOrThrow({ where: { id: loadId } })).status;
