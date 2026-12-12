import { expect, test } from "./test";
import { createLoad, evidence, localDateTime, signIn, statusBadge } from "./helpers";

test("TC-S-01 US-01/AC-01-1: yük ilanı yayınlanır ve listede görünür", async ({ browser }) => {
  const page = await signIn(browser, "shipper");
  await page.getByRole("link", { name: "Yeni yük ilanı" }).click();
  await page.getByLabel("Çıkış ili").selectOption("Isparta");
  await page.getByLabel("Varış ili").selectOption("İstanbul");
  await page.getByLabel("Yük türü").selectOption({ label: "Donmuş gıda" });
  await page.getByLabel("Ağırlık (ton)").fill("18");
  await page.getByLabel("Yükleme tarihi ve saati").fill(localDateTime(48));
  await page.getByLabel("Zorunlu kasa tipi").selectOption({ label: "Frigorifik" });
  await page.getByLabel("Soğuk zincir gerekli").check();
  await page.getByLabel("İstenen sıcaklık (°C)").fill("-18");
  await page.getByRole("button", { name: "İlanı yayınla" }).click();

  await page.waitForURL(/\/loads\/c\w+/);
  await expect(statusBadge(page)).toHaveText("İlan Açık");
  const listingNo = (await page.getByText(/İlan no: #\d+/).textContent())!.match(/#\d+/)![0];
  await evidence(page, "TC-S-01");
  await page.goto("/shipper/loads");
  await expect(page.getByTestId("load-card").filter({ hasText: listingNo })).toContainText("18 ton");
  await page.goto("/loads?from=Isparta&to=İstanbul");
  await expect(page.getByTestId("load-card").filter({ hasText: listingNo })).toBeVisible();
});

test("TC-S-01 UC-01 A1: taslak kaydedilir, düzenlenir ve yayınlanır", async ({ browser }) => {
  const page = await signIn(browser, "shipper");
  await page.goto("/loads/new");
  await page.getByLabel("Çıkış ili").selectOption("Burdur");
  await page.getByLabel("Varış ili").selectOption("Antalya");
  await page.getByLabel("Ağırlık (ton)").fill("5");
  await page.getByLabel("Yükleme tarihi ve saati").fill(localDateTime(30));
  await page.getByRole("button", { name: "Taslak olarak kaydet" }).click();
  await page.waitForURL(/\/loads\/c\w+/);
  await expect(statusBadge(page)).toHaveText("Taslak");
  await page.getByRole("link", { name: "Düzenle" }).click();
  await expect(page.getByLabel("Çıkış ili")).toHaveValue("Burdur");
  await page.getByLabel("Ağırlık (ton)").fill("6.5");
  await page.getByRole("button", { name: "İlanı yayınla" }).click();
  await expect(statusBadge(page)).toHaveText("İlan Açık");
  await expect(page.getByText("6,5 ton")).toBeVisible();
});

test("TC-S-02 US-01/AC-01-2: sınır dışı değerler alan hatasıyla reddedilir", async ({ browser }) => {
  const page = await signIn(browser, "shipper");
  await page.goto("/loads/new");
  await page.getByLabel("Çıkış ili").selectOption("Isparta");
  await page.getByLabel("Varış ili").selectOption("İstanbul");
  await page.getByLabel("Yükleme tarihi ve saati").fill(localDateTime(48));
  const submit = page.getByRole("button", { name: "İlanı yayınla" });

  await page.getByLabel("Ağırlık (ton)").fill("0");
  await submit.click();
  await expect(page.locator("#weightTons-error")).toHaveText("Yük ağırlığı en az 1 ton olmalıdır.");
  await page.getByLabel("Ağırlık (ton)").fill("45");
  await submit.click();
  await expect(page.locator("#weightTons-error")).toHaveText("Yük ağırlığı en fazla 40 ton olabilir.");
  await evidence(page, "TC-S-02");
  await page.getByLabel("Ağırlık (ton)").fill("18");
  await page.getByLabel("Yükleme tarihi ve saati").fill(localDateTime(-2));
  await submit.click();
  await expect(page.locator("#loadingAt-error")).toHaveText("Tarih gelecekte olmalıdır.");
  await expect(page).toHaveURL(/\/loads\/new$/);

  // Sunucu tarafı: istemci doğrulaması atlansa da kayıt oluşmaz.
  const response = await page.request.post("/api/loads", { data: { originCity: "Isparta", destinationCity: "İstanbul", cargoType: "GENEL", weightTons: 45 } });
  expect(response.status()).toBe(400);
});

test("TC-S-03 US-02/AC-02-1, AC-02-2: araç kaydı ve boş araç ilanı", async ({ browser }) => {
  const page = await signIn(browser, "otherCarrier");
  await page.goto("/carrier/vehicles");
  await page.getByLabel("Plaka").fill("99 ABC 123");
  await page.getByRole("button", { name: "Aracı kaydet" }).click();
  await expect(page.locator("#plate-error")).toContainText("Geçerli bir plaka girin");
  await expect(page.locator("#maxTonnage-error")).toBeVisible();
  await expect(page.locator("#documentNo-error")).toBeVisible();
  await evidence(page, "TC-S-03-gecersiz");

  await page.getByLabel("Plaka").fill("32 TST 777");
  await page.getByLabel("Kasa tipi").selectOption({ label: "Frigorifik" });
  await page.getByLabel("Azami tonaj (ton)").fill("24");
  await page.getByLabel("SRC / K1 belge no").fill("SRC777001");
  await page.getByLabel("En düşük sıcaklık (°C)").fill("-25");
  await page.getByLabel("En yüksek sıcaklık (°C)").fill("5");
  await page.getByRole("button", { name: "Aracı kaydet" }).click();
  const vehicle = page.getByTestId("vehicle-card").filter({ hasText: "32 TST 777" });
  await expect(vehicle).toContainText("Doğrulanmamış");

  await page.goto("/carrier/listings");
  await page.getByLabel("Araç").selectOption({ label: "32 TST 777 · Frigorifik · 24 ton" });
  await page.getByLabel("Çıkış ili").selectOption("Isparta");
  await page.getByLabel("Varış ili").selectOption("Trabzon");
  await page.getByLabel("Müsaitlik başlangıcı").fill(localDateTime(24));
  await page.getByLabel("Müsaitlik bitişi").fill(localDateTime(72));
  await page.getByRole("button", { name: "İlanı yayınla" }).click();
  await expect(page.getByTestId("vehicle-listing-card").filter({ hasText: "Trabzon" })).toBeVisible();

  await page.goto("/vehicle-listings");
  await page.getByLabel("Çıkış ili").selectOption("Isparta");
  await page.getByLabel("Varış ili").selectOption("Trabzon");
  await page.getByLabel("Kasa tipi").selectOption({ label: "Frigorifik" });
  await page.getByRole("button", { name: "Filtrele" }).click();
  const listing = page.getByTestId("vehicle-listing-card");
  await expect(listing).toHaveCount(1);
  await expect(listing).toContainText("24 ton");
  await expect(listing).toContainText("-25..5 °C");
  await evidence(page, "TC-S-03");
});

test("TC-S-04 US-03/AC-03-1, AC-03-2: çoklu filtre ve boş sonuç", async ({ browser }) => {
  // Aynı güzergâhta, puanı 4'ün altında olmayan ama kasa tipi farklı ilanlar da bulunur (demo verisi).
  await createLoad(await signIn(browser, "shipper"), { weightTons: 11 });
  const page = await signIn(browser, "carrier");
  await page.goto("/loads");
  await page.getByLabel("Çıkış ili").selectOption("Isparta");
  await page.getByLabel("Varış ili").selectOption("İstanbul");
  await page.getByLabel("Kasa tipi").selectOption({ label: "Frigorifik" });
  await page.getByLabel("Min. puan").selectOption("4");
  const started = Date.now();
  await page.getByRole("button", { name: "Filtrele" }).click();
  await page.waitForURL(/minRating=4/);
  await expect(page.getByTestId("result-count")).toBeVisible();
  const elapsed = Date.now() - started;
  test.info().annotations.push({ type: "ölçüm", description: `filtre sonucu ${elapsed} ms` });
  expect(elapsed).toBeLessThanOrEqual(2_000);

  const cards = await page.getByTestId("load-card").allTextContents();
  expect(cards.length).toBeGreaterThan(0);
  for (const card of cards) {
    expect(card).toMatch(/Isparta.*İstanbul/);
    expect(card).toContain("Frigorifik");
    expect(Number(/(\d(?:,\d)?) \(\d+\)/.exec(card)![1].replace(",", "."))).toBeGreaterThanOrEqual(4);
  }
  await evidence(page, "TC-S-04");

  await page.getByLabel("Kasa tipi").selectOption({ label: "Damperli" });
  await page.getByRole("button", { name: "Filtrele" }).click();
  await expect(page.getByText("Kriterlerinize uygun ilan bulunamadı")).toBeVisible();
  await evidence(page, "TC-S-04-bos");
  await page.getByRole("link", { name: "Filtreleri temizle" }).last().click();
  await expect(page).toHaveURL(/\/loads$/);
  await expect(page.getByTestId("load-card").first()).toBeVisible();
});

test("TC-S-04 BUG-03: filtreleri temizle form alanlarını da sıfırlar", async ({ browser }) => {
  test.fail(true, "Bilinen hata BUG-03: seçim alanları eski değerde kalıyor");
  const page = await signIn(browser, "carrier");
  await page.goto("/loads");
  await page.getByLabel("Çıkış ili").selectOption("Isparta");
  await page.getByLabel("Min. puan").selectOption("4");
  await page.getByLabel("En az tonaj").fill("5");
  await page.getByRole("button", { name: "Filtrele" }).click();
  await page.waitForURL(/from=Isparta/);
  await page.getByRole("link", { name: "Filtreleri temizle" }).first().click();
  await expect(page).toHaveURL(/\/loads$/);
  for (const label of ["Çıkış ili", "Min. puan", "En az tonaj"]) await expect(page.getByLabel(label)).toHaveValue("", { timeout: 2_000 });
});
