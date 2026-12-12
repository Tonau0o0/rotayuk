import { randomInt } from "node:crypto";
import path from "node:path";
import { expect, type Browser, type Page } from "./test";

export const PASSWORD = "Rota1234";
export const ACCOUNTS = {
  admin: "admin@rotayuk.test",
  shipper: "yuk1@rotayuk.test",
  otherShipper: "yuk2@rotayuk.test",
  carrier: "sofor1@rotayuk.test", // 24 t frigorifik
  otherCarrier: "sofor2@rotayuk.test", // 18 t tenteli
} as const;

/** Kullanıcıyı giriş ekranından, kendi tarayıcı bağlamında oturum açtırır. */
export async function signIn(browser: Browser, account: keyof typeof ACCOUNTS): Promise<Page> {
  const context = await browser.newContext({ viewport: { width: 1200, height: 900 } });
  const page = await context.newPage();
  await page.goto("/login");
  await page.getByLabel("E-posta").fill(ACCOUNTS[account]);
  await page.getByLabel("Parola").fill(PASSWORD);
  await page.getByRole("button", { name: "Giriş yap" }).click();
  await page.waitForURL((url) => !url.pathname.startsWith("/login"));
  return page;
}

/** Kanıt: gerçek koşudan alınan ekran görüntüsü (EVIDENCE=<sürüm> ile o sürümün klasörüne yazılır). */
export async function evidence(page: Page, name: string) {
  if (process.env.EVIDENCE) await page.screenshot({ path: path.resolve("../05_Dynamic_Testing/evidence", process.env.EVIDENCE, `${name}.png`) });
}

export const statusBadge = (page: Page) => page.getByTestId("status").first();

/** İstanbul saatine göre `datetime-local` değeri */
export const localDateTime = (hoursFromNow: number) =>
  new Date(Date.now() + (hoursFromNow + 3) * 3_600_000).toISOString().slice(0, 16);

const isoFromNow = (hours: number) => new Date(Date.now() + hours * 3_600_000).toISOString();

/** Oturum çerezleriyle API çağrısı; yalnız ön koşul hazırlığında kullanılır. */
export async function post<T = { id: string }>(page: Page, url: string, data: object = {}): Promise<T> {
  const response = await page.request.post(url, { data });
  expect(response.ok(), `${url}: ${await response.text()}`).toBe(true);
  return response.json();
}

export const createLoad = (shipper: Page, over: object = {}) =>
  post<{ id: string; listingNo: number }>(shipper, "/api/loads", {
    originCity: "Isparta", destinationCity: "İstanbul", cargoType: "DONMUS_GIDA", weightTons: 15, loadingAt: isoFromNow(72),
    requiredBodyType: "FRIGORIFIK", requiresColdChain: true, requiredTempC: -18, ...over,
  });

/** Kaydedilmiş ve (istenirse) yönetici tarafından doğrulanmış yeni frigorifik araç. */
export async function createVehicle(carrier: Page, { verified = true } = {}) {
  const plate = `32 SYS ${randomInt(10_000, 100_000)}`;
  const vehicle = await post(carrier, "/api/vehicles", {
    plate, bodyType: "FRIGORIFIK", maxTonnage: 24, documentNo: "SRC432199", coolingMinC: -25, coolingMaxC: 5,
  });
  if (verified) {
    const admin = await signIn(carrier.context().browser()!, "admin");
    expect((await admin.request.patch(`/api/admin/vehicles/${vehicle.id}`, { data: { status: "VERIFIED" } })).ok()).toBe(true);
    await admin.context().close();
  }
  return { id: vehicle.id, plate };
}

/** Eşleşmiş sevkiyat; `departed` ise yola çıkmış olur. Her sevkiyat kendi aracını kullanır (CR-02: meşgul araç eşleşemez). */
export async function createShipment(shipper: Page, carrier: Page, { departed = false } = {}) {
  const load = await createLoad(shipper);
  const vehicle = await createVehicle(carrier);
  const offer = await post(carrier, "/api/offers", { direction: "CARRIER_OFFER", loadId: load.id, vehicleId: vehicle.id });
  const { shipmentId } = await post<{ shipmentId: string }>(shipper, `/api/offers/${offer.id}/accept`);
  if (departed) await post(carrier, `/api/shipments/${shipmentId}/start`);
  const { deliveryCode } = await (await shipper.request.get(`/api/shipments/${shipmentId}`)).json();
  return { id: shipmentId, load, deliveryCode: deliveryCode as string, url: `/shipments/${shipmentId}` };
}

/** Doğru kodla aynı olmayan, biçimi geçerli kod */
export const wrongCode = (code: string) => (code === "111111" ? "222222" : "111111");
