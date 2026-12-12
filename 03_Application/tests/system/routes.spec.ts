import { expect, test, type Page } from "./test";
import { evidence, signIn } from "./helpers";

async function planRoute(page: Page, origin: string, destination: string, interval: string) {
  await page.getByLabel("Başlangıç").selectOption(origin);
  await page.getByLabel("Varış").selectOption(destination);
  await page.getByLabel("Mola aralığı (saat)").fill(interval);
  await page.getByRole("button", { name: "Rota oluştur" }).click();
}

test("TC-S-06 US-05/AC-05-1, AC-05-2: mola duraklı rota ve geçersiz aralık", async ({ browser }) => {
  const page = await signIn(browser, "carrier");
  await page.goto("/routes");
  const started = Date.now();
  await planRoute(page, "İstanbul", "Kayseri", "4");
  await expect(page.getByTestId("route-result")).toBeVisible();
  const elapsed = Date.now() - started;
  test.info().annotations.push({ type: "ölçüm", description: `rota ${elapsed} ms` });
  expect(elapsed).toBeLessThanOrEqual(3_000);

  const distance = Number((await page.getByTestId("distance").textContent())!.replace(/[^\d,]/g, "").replace(",", "."));
  expect(distance).toBeGreaterThan(700);
  expect(distance).toBeLessThan(900);
  const breaks = page.getByTestId("breaks").getByRole("listitem");
  await expect(breaks).toHaveCount(2); // ≈ 11 sa sürüş: 4. ve 8. saat
  for (const text of await breaks.allTextContents()) expect(Number(/(\d+) dk/.exec(text.split("·").at(-1)!)![1])).toBeGreaterThanOrEqual(45);
  await expect(page.getByTestId("break-time")).toHaveText("1 sa 30 dk");
  await expect(page.getByTestId("map")).toBeVisible();
  await page.waitForLoadState("networkidle");
  await evidence(page, "TC-S-06");

  for (const interval of ["5", "0.5"]) {
    await planRoute(page, "İstanbul", "Kayseri", interval);
    await expect(page.locator("#breakIntervalH-error")).toContainText("geçerli aralık 1,0–4,5 saat");
  }
  await evidence(page, "TC-S-06-gecersiz");
});

test("TC-S-07 US-06/AC-06-1, AC-06-2: radar işaretleri, 2 km uyarısı ve yedek katman", async ({ browser, request }) => {
  const page = await signIn(browser, "carrier");
  await page.goto("/routes");
  await planRoute(page, "Kocaeli", "Sakarya", "2");
  const radars = page.getByTestId("radars").getByRole("listitem");
  await expect(radars.first()).toBeVisible();
  await expect(page.locator('.leaflet-marker-icon[title*="radar"], .leaflet-marker-icon[title*="Çevirme"]').first()).toBeVisible();
  await page.getByRole("button", { name: "Sürüş simülasyonu" }).click();
  const alerts = page.getByTestId("radar-alerts").getByRole("listitem");
  await expect(alerts.first()).toBeVisible({ timeout: 30_000 });
  const distance = Number(/([\d,]+) km içinde/.exec((await alerts.first().textContent())!)![1].replace(",", "."));
  expect(distance).toBeLessThanOrEqual(2);
  await evidence(page, "TC-S-07");

  await request.put("/api/mock/radar", { data: { status: 503 } });
  try {
    await planRoute(page, "Kocaeli", "Sakarya", "2");
    await expect(page.getByText("Canlı trafik verisi geçici olarak alınamadı, yerel veriler gösteriliyor", { exact: true })).toBeVisible();
    await evidence(page, "TC-S-07-yedek");
  } finally {
    await request.put("/api/mock/radar", { data: {} });
  }
});

test("TC-S-07 topluluk radar bildirimi yönetici onayına düşer", async ({ browser }) => {
  const [carrier, admin] = [await signIn(browser, "carrier"), await signIn(browser, "admin")];
  await carrier.goto("/routes");
  await planRoute(carrier, "Isparta", "Burdur", "1");
  await carrier.getByLabel("Enlem").fill("37.75");
  await carrier.getByLabel("Boylam").fill("30.45");
  await carrier.getByLabel("Açıklama").fill("Sistem testi çevirme noktası");
  await carrier.getByRole("button", { name: "Bildir", exact: true }).click();
  await expect(carrier.getByText("Bildiriminiz yönetici onayına gönderildi.")).toBeVisible();
  await admin.goto("/admin");
  const row = admin.getByRole("row").filter({ hasText: "Sistem testi çevirme noktası" });
  await row.getByRole("button", { name: "Doğrula" }).click();
  await expect(row).toHaveCount(0);
});

test("TC-S-07 BUG-05: onaylanan radar bildirimi rotada işaretlenir ve 2 km kala uyarı verir", async ({ browser }) => {
  const [carrier, admin] = [await signIn(browser, "carrier"), await signIn(browser, "admin")];
  const description = "UAT-04 radar bildirimi";
  await carrier.goto("/routes");
  await planRoute(carrier, "İstanbul", "Kayseri", "4");
  // UAT-04 adımları: simülasyon konumundan, enlem/boylam boş bırakılarak bildirim
  await carrier.getByRole("button", { name: "Sürüş simülasyonu" }).click();
  await carrier.waitForTimeout(3_000);
  await carrier.getByRole("button", { name: "Simülasyonu durdur" }).click();
  await carrier.getByLabel("Açıklama").fill(description);
  await carrier.getByRole("button", { name: "Bildir", exact: true }).click();
  await expect(carrier.getByText("Bildiriminiz yönetici onayına gönderildi.")).toBeVisible();

  const replan = async () => {
    await carrier.goto("/routes");
    await planRoute(carrier, "İstanbul", "Kayseri", "4");
    await expect(carrier.getByTestId("route-result")).toBeVisible();
  };
  const reported = carrier.getByTestId("radars").getByRole("listitem").filter({ hasText: description });
  await replan();
  await expect(reported).toHaveCount(0); // onaydan önce görünmez
  await admin.goto("/admin");
  const row = admin.getByRole("row").filter({ hasText: description });
  await row.getByRole("button", { name: "Doğrula" }).click();
  await expect(row).toHaveCount(0);

  await replan();
  await expect(reported).toHaveCount(1);
  await expect(carrier.locator(`.leaflet-marker-icon[title*="${description}"]`)).toHaveCount(1);
  await carrier.getByRole("button", { name: "Sürüş simülasyonu" }).click();
  const alert = carrier.getByTestId("radar-alerts").getByRole("listitem").filter({ hasText: description });
  await expect(alert).toBeVisible({ timeout: 30_000 });
  const distance = Number(/([\d,]+) km içinde/.exec((await alert.textContent())!)![1].replace(",", "."));
  expect(distance).toBeLessThanOrEqual(2);
  test.info().annotations.push({ type: "ölçüm", description: `uyarı mesafesi ${distance} km` });
  await evidence(carrier, "TC-S-07-BUG-05");
});
