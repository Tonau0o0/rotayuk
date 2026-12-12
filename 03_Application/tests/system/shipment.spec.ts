import { expect, test } from "./test";
import { createShipment, evidence, signIn, statusBadge, wrongCode } from "./helpers";

test("TC-S-08 US-07/AC-07-1, AC-07-2: canlı takip ve kodla teslim", async ({ browser }) => {
  test.setTimeout(150_000);
  const [shipper, carrier, stranger] = [await signIn(browser, "shipper"), await signIn(browser, "carrier"), await signIn(browser, "otherShipper")];
  const shipment = await createShipment(shipper, carrier);

  await carrier.goto(shipment.url);
  carrier.once("dialog", (dialog) => dialog.accept());
  await carrier.getByRole("button", { name: "Yola çık" }).click();
  await expect(statusBadge(carrier)).toHaveText("Yolda");
  await carrier.getByRole("button", { name: "Simülasyonla paylaş" }).click();
  await expect(carrier.getByTestId("sharing-status")).toContainText("Son gönderim");

  await shipper.goto(shipment.url);
  const location = shipper.getByTestId("last-location");
  await expect(location).toContainText("Son konum");
  const first = await location.textContent();
  // 30 sn'lik gönderme + 30 sn'lik sorgulama döngüsü: en geç 60 sn'de yeni konum görünür.
  await expect(location).not.toHaveText(first!, { timeout: 65_000 });
  await expect(shipper.locator('.leaflet-marker-icon[title="Araç konumu"]')).toBeVisible();
  await location.scrollIntoViewIfNeeded();
  await evidence(shipper, "TC-S-08-takip");

  const foreign = await stranger.request.get(`/api/shipments/${shipment.id}/location`);
  expect(foreign.status()).toBe(403);
  await stranger.goto(shipment.url);
  await expect(stranger.getByText("İstanbul")).toHaveCount(0);

  await carrier.getByLabel("6 haneli teslim kodu").fill(wrongCode(shipment.deliveryCode));
  await carrier.getByRole("button", { name: "Teslim et" }).click();
  await expect(carrier.getByText("Teslim kodu hatalı. Kalan deneme hakkı: 4.")).toBeVisible();
  await expect(statusBadge(carrier)).toHaveText("Yolda");
  await evidence(carrier, "TC-S-08-yanlis-kod");

  await carrier.getByLabel("6 haneli teslim kodu").fill(shipment.deliveryCode);
  await carrier.getByRole("button", { name: "Teslim et" }).click();
  await expect(statusBadge(carrier)).toHaveText("Teslim Edildi");
  await expect(carrier.getByTestId("sharing-status")).toHaveCount(0);
  await evidence(carrier, "TC-S-08-teslim");
  expect((await shipper.request.get(`/api/shipments/${shipment.id}/location`)).status()).toBe(403);
});

test("TC-S-11 CR-01: kilitlenen kodu yük sahibi yeniler ve teslim tamamlanır", async ({ browser }) => {
  const [shipper, carrier] = [await signIn(browser, "shipper"), await signIn(browser, "carrier")];
  const shipment = await createShipment(shipper, carrier, { departed: true });
  await carrier.goto(shipment.url);
  for (const remaining of [4, 3, 2, 1, 0]) {
    await carrier.getByLabel("6 haneli teslim kodu").fill(wrongCode(shipment.deliveryCode));
    await carrier.getByRole("button", { name: "Teslim et" }).click();
    await expect(carrier.getByText(remaining ? `Kalan deneme hakkı: ${remaining}.` : /kilitlendi/).first()).toBeVisible();
  }
  await evidence(carrier, "TC-S-11-kilitli");

  await shipper.goto(shipment.url);
  await evidence(shipper, "TC-S-11-yenileme");
  await shipper.getByRole("button", { name: "Yeni kod oluştur (3 hak)" }).click();
  await expect(shipper.getByTestId("delivery-code")).not.toHaveText(shipment.deliveryCode);
  await expect(shipper.getByRole("button", { name: /Yeni kod oluştur/ })).toHaveCount(0);
  const renewed = ((await shipper.getByTestId("delivery-code").textContent()) ?? "").trim();

  await carrier.getByLabel("6 haneli teslim kodu").fill(renewed);
  await carrier.getByRole("button", { name: "Teslim et" }).click();
  await expect(statusBadge(carrier)).toHaveText("Teslim Edildi");
});

test("TC-N-04 NFR-04: teslimden sonra konum yayını ≤ 60 sn'de durur", async ({ browser }) => {
  test.setTimeout(180_000);
  const [shipper, carrier] = [await signIn(browser, "shipper"), await signIn(browser, "carrier")];
  const shipment = await createShipment(shipper, carrier, { departed: true });

  const log: { at: number; who: string; method: string; status: number }[] = [];
  for (const [who, page] of [["yük sahibi", shipper], ["taşıyıcı", carrier]] as const) {
    page.on("response", (r) => {
      if (r.url().endsWith(`/api/shipments/${shipment.id}/location`)) log.push({ at: Date.now(), who, method: r.request().method(), status: r.status() });
    });
  }
  await carrier.goto(shipment.url);
  await carrier.getByRole("button", { name: "Simülasyonla paylaş" }).click();
  await expect(carrier.getByTestId("sharing-status")).toContainText("Son gönderim");
  await shipper.goto(shipment.url);
  await expect(shipper.getByTestId("last-location")).toContainText("Son konum");

  // Teslim, taşıyıcı ekranı açık kalacak biçimde API üzerinden onaylanır: en kötü durum.
  expect((await carrier.request.post(`/api/shipments/${shipment.id}/deliver`, { data: { code: shipment.deliveryCode } })).status()).toBe(200);
  const delivered = Date.now();
  await carrier.waitForTimeout(75_000);

  const after = log.filter((e) => e.at >= delivered).map((e) => ({ ...e, at: `+${((e.at - delivered) / 1000).toFixed(1)} sn` }));
  test.info().annotations.push({ type: "ölçüm", description: `teslim sonrası istekler: ${JSON.stringify(after)}` });
  expect(after.filter((e) => e.status < 400)).toEqual([]); // teslimden sonra hiç konum verisi yazılmaz/okunmaz
  expect(log.filter((e) => e.at >= delivered + 60_000)).toEqual([]); // istemciler sorgulamayı bırakmıştır
  await expect(statusBadge(shipper)).toHaveText("Teslim Edildi");
  await evidence(shipper, "TC-N-04");
});

test("TC-S-09 US-08/AC-08-1, AC-08-2: gecikme bildirimi ve karşılıklı puanlama", async ({ browser }) => {
  const [shipper, carrier] = [await signIn(browser, "shipper"), await signIn(browser, "carrier")];
  const shipment = await createShipment(shipper, carrier, { departed: true });

  await carrier.goto(shipment.url);
  await carrier.getByLabel("Neden").selectOption({ label: "Hava muhalefeti" });
  await carrier.getByLabel("Tahmini gecikme (dk)").fill("120");
  await carrier.getByRole("button", { name: "Gecikmeyi bildir" }).click();
  await expect(carrier.getByTestId("delays")).toContainText("Hava muhalefeti");
  await shipper.goto("/notifications");
  await expect(shipper.getByText(`#${shipment.load.listingNo}: Hava muhalefeti nedeniyle yaklaşık 120 dk gecikme bekleniyor.`)).toBeVisible();
  await evidence(shipper, "TC-S-09-gecikme");

  await shipper.goto(shipment.url);
  await expect(shipper.getByTestId("delays")).toContainText(/120 dk · .*\d{2}:\d{2}/);
  const rate = async (page: typeof shipper, rating: string, comment = "") => {
    await page.getByLabel(/için puanınız/).selectOption(rating);
    await page.getByLabel("Yorum (isteğe bağlı)").fill(comment);
    await page.getByRole("button", { name: "Puanla" }).click();
  };
  // Yolda: form yok, gerekçe ekranda; doğrudan API isteği de reddedilir (BUG-04, AC-08-2).
  const ratingForm = (page: typeof shipper) => page.getByLabel(/için puanınız/);
  const review = (page: typeof shipper) => page.request.post(`/api/shipments/${shipment.id}/reviews`, { data: { rating: 5 } });
  await expect(shipper.getByTestId("review-blocked")).toContainText("teslim edilmeden");
  await expect(ratingForm(shipper)).toHaveCount(0);
  expect((await review(shipper)).status()).toBe(409);
  await evidence(shipper, "TC-S-09-erken");

  await carrier.request.post(`/api/shipments/${shipment.id}/deliver`, { data: { code: shipment.deliveryCode } });
  await shipper.reload();
  const ratingText = () => shipper.getByTestId("carrier").textContent();
  const before = await ratingText();
  const staleTab = await shipper.context().newPage(); // puanlamadan önce açılmış ikinci sekme
  await staleTab.goto(shipment.url);
  await rate(shipper, "5", "Zamanında ve özenli.");
  await expect(shipper.getByTestId("reviews")).toContainText("Zamanında ve özenli.");
  expect(await ratingText()).not.toBe(before);
  await expect(statusBadge(shipper)).toHaveText("Teslim Edildi");
  // Puanladıktan sonra form görünmez; sayfa yenilense de geri gelmez.
  await expect(ratingForm(shipper)).toHaveCount(0);
  await shipper.reload();
  await expect(shipper.getByTestId("review-blocked")).toContainText("daha önce");
  await expect(ratingForm(shipper)).toHaveCount(0);
  // Eski sekmede kalan formdan ikinci gönderim sunucuda reddedilir ve gerekçesi ekranda görünür.
  await rate(staleTab, "1");
  await expect(staleTab.getByRole("alert").filter({ hasText: /zaten|daha önce/i }).first()).toBeVisible();
  await evidence(staleTab, "TC-S-09-mukerrer");

  await carrier.reload();
  await rate(carrier, "4");
  await expect(statusBadge(carrier)).toHaveText("Tamamlandı");
  await expect(ratingForm(carrier)).toHaveCount(0);
  await evidence(carrier, "TC-S-09-tamamlandi");
});
