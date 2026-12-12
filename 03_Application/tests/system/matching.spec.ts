import { expect, test } from "./test";
import { createLoad, createShipment, createVehicle, evidence, post, signIn, statusBadge } from "./helpers";

test("TC-S-05 US-04/AC-04-1, AC-04-2: uyumsuz teklif engellenir, uyumlu teklif eşleşir", async ({ browser }) => {
  const [shipper, carrier, tented] = [await signIn(browser, "shipper"), await signIn(browser, "carrier"), await signIn(browser, "otherCarrier")];
  const load = await createLoad(shipper, { weightTons: 20 });

  // 18 t tenteli araç: hem tonaj hem soğuk zincir uyumsuz
  await tented.goto(`/loads/${load.id}`);
  await tented.getByLabel("Araç").selectOption({ label: "34 RY 202 · Tenteli · 18 ton" });
  await tented.getByRole("button", { name: "Teklif gönder" }).click();
  await expect(tented.getByRole("alert").filter({ hasText: /tonaj|soğuk/i }).first()).toBeVisible();
  await evidence(tented, "TC-S-05-uyumsuz");
  await shipper.goto(`/loads/${load.id}`);
  await expect(statusBadge(shipper)).toHaveText("İlan Açık");

  await carrier.goto(`/loads/${load.id}`);
  await carrier.getByRole("button", { name: "Teklif gönder" }).click();
  await expect(statusBadge(carrier)).toHaveText("Teklif Bekliyor");

  await shipper.goto("/offers");
  const offer = shipper.getByTestId("offer-card").filter({ hasText: `#${load.listingNo}` });
  await offer.getByRole("button", { name: "Onayla" }).click();
  await offer.getByRole("link", { name: "Sevkiyata git" }).click();
  await expect(statusBadge(shipper)).toHaveText("Eşleşti");
  const code = await shipper.getByTestId("delivery-code").textContent();
  expect(code).toMatch(/^\d{6}$/);
  await evidence(shipper, "TC-S-05-yuk-sahibi");

  await carrier.goto(new URL(shipper.url()).pathname);
  await expect(statusBadge(carrier)).toHaveText("Eşleşti");
  await expect(carrier.getByTestId("delivery-code")).toHaveCount(0);
  expect(await carrier.content()).not.toContain(code!);
  await evidence(carrier, "TC-S-05-tasiyici");
  await post(shipper, `/api${new URL(shipper.url()).pathname}/cancel`); // demo aracı sonraki teste boş kalsın (CR-02)
});

test("TC-S-05 UC-02 A1: yük sahibi boş araç ilanına talep gönderir, taşıyıcı onaylar", async ({ browser }) => {
  const [shipper, carrier] = [await signIn(browser, "shipper"), await signIn(browser, "carrier")];
  const load = await createLoad(shipper);
  await shipper.goto("/vehicle-listings?from=Isparta&to=İstanbul&bodyType=FRIGORIFIK");
  await shipper.getByTestId("vehicle-listing-card").first().getByRole("link").click();
  await shipper.getByLabel("Yük ilanınız").selectOption(load.id);
  await shipper.getByRole("button", { name: "Talep gönder" }).click();
  await shipper.waitForURL(/\/offers$/);

  await carrier.goto("/offers");
  const request = carrier.getByTestId("offer-card").filter({ hasText: `#${load.listingNo}` });
  await request.getByRole("button", { name: "Onayla" }).click();
  await expect(request.getByRole("link", { name: "Sevkiyata git" })).toBeVisible();
  await shipper.goto("/notifications");
  await expect(shipper.locator("main")).toContainText(`#${load.listingNo}`);
});

test("TC-S-12 CR-02: doğrulanmamış araç teklif veremez, meşgul aracın ikinci teklifi kabul edilemez", async ({ browser }) => {
  const [shipper, carrier, admin] = [await signIn(browser, "shipper"), await signIn(browser, "carrier"), await signIn(browser, "admin")];
  const vehicle = await createVehicle(carrier, { verified: false });
  const [first, second] = [await createLoad(shipper), await createLoad(shipper)];
  const offerFor = async (load: { id: string }) => {
    await carrier.goto(`/loads/${load.id}`);
    await carrier.getByLabel("Araç").selectOption(vehicle.id);
    await carrier.getByRole("button", { name: "Teklif gönder" }).click();
  };
  await offerFor(first);
  await expect(carrier.getByRole("alert").filter({ hasText: "doğrulanmadığı için" }).first()).toBeVisible();
  await evidence(carrier, "TC-S-12-dogrulanmamis");

  await admin.goto("/admin");
  const row = admin.getByTestId("admin-vehicle").filter({ hasText: vehicle.plate });
  await row.getByRole("button", { name: "Doğrula" }).click();
  await expect(row).toContainText("Doğrulandı");
  for (const load of [first, second]) {
    await offerFor(load);
    await expect(statusBadge(carrier)).toHaveText("Teklif Bekliyor");
  }

  await shipper.goto("/offers");
  const card = (load: { listingNo: number }) => shipper.getByTestId("offer-card").filter({ hasText: `#${load.listingNo}` });
  await card(first).getByRole("button", { name: "Onayla" }).click();
  await expect(card(first).getByRole("link", { name: "Sevkiyata git" })).toBeVisible();
  await card(second).getByRole("button", { name: "Onayla" }).click();
  await expect(shipper.getByText(/devam eden başka bir sevkiyatta/).first()).toBeVisible();
  await evidence(shipper, "TC-S-12-mesgul");
  await shipper.goto(`/loads/${second.id}`);
  await expect(statusBadge(shipper)).toHaveText("Teklif Bekliyor");
});

test("TC-S-10 yönetici araç doğrular ve yoldaki sevkiyatı acil iptal eder", async ({ browser }) => {
  const [admin, shipper, carrier] = [await signIn(browser, "admin"), await signIn(browser, "shipper"), await signIn(browser, "carrier")];
  const created = await carrier.request.post("/api/vehicles", { data: { plate: "32 TST 888", bodyType: "ACIK", maxTonnage: 12, documentNo: "SRC888001" } });
  expect(created.status()).toBe(201);
  await admin.goto("/admin");
  const row = admin.getByTestId("admin-vehicle").filter({ hasText: "32 TST 888" });
  await expect(row).toContainText("Doğrulanmamış");
  await row.getByRole("button", { name: "Doğrula" }).click();
  await expect(row).toContainText("Doğrulandı");
  await evidence(admin, "TC-S-10-arac");

  const shipment = await createShipment(shipper, carrier, { departed: true });
  await carrier.goto(shipment.url);
  await expect(carrier.getByRole("button", { name: "İptal et" })).toHaveCount(0);
  await admin.goto(shipment.url);
  await admin.getByLabel("Gerekçe (isteğe bağlı)").fill("Araç kazaya karıştı");
  await admin.getByRole("button", { name: "İptal et" }).click();
  await expect(statusBadge(admin)).toHaveText("İptal Edildi");
  await evidence(admin, "TC-S-10-iptal");
  await shipper.goto(shipment.url);
  await expect(shipper.getByText("İptal gerekçesi: Araç kazaya karıştı")).toBeVisible();
});
