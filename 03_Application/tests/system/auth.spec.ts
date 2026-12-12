import { expect, test } from "./test";

/** FR-01 arayüz akışı (TC-I-01'in ekran karşılığı). */
test("FR-01 kayıt: zayıf parola reddedilir, geçerli kayıt oturum açar, çıkış yapılır", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: "Taşıyıcı olarak kaydol" }).click();
  await page.getByLabel("Ad soyad / Firma adı").fill("Deneme Taşıyıcı");
  await page.getByLabel("E-posta").fill(`deneme-${Date.now()}@rotayuk.test`);
  await page.getByLabel("Parola").fill("sadeceharf");
  await page.getByRole("button", { name: "Kayıt ol" }).click();
  await expect(page.locator("#password-error")).toHaveText("Parola en az 1 rakam içermelidir.");
  await page.getByLabel("Parola").fill("Parola123");
  await page.getByRole("button", { name: "Kayıt ol" }).click();
  await page.waitForURL(/\/loads$/);
  await expect(page.locator("header")).toContainText("Deneme Taşıyıcı");
  // Rolüne kapalı sayfa kendi ana sayfasına, oturumsuz istek girişe yönlenir.
  await page.goto("/admin");
  await expect(page).toHaveURL(/\/loads$/);
  // Ön-yüklemeler bitmeden çıkış yapılması ayrı test edilir (security.spec.ts, BUG-01).
  await page.waitForLoadState("networkidle");
  await page.getByRole("button", { name: "Çıkış yap" }).click();
  await expect(page.locator("header").getByRole("link", { name: "Giriş" })).toBeVisible();
  await page.goto("/shipments");
  await expect(page).toHaveURL(/\/login\?callbackUrl=/);
  await page.getByLabel("E-posta").fill("yok@rotayuk.test");
  await page.getByLabel("Parola").fill("Yanlis123");
  await page.getByRole("button", { name: "Giriş yap" }).click();
  await expect(page.getByText("E-posta ya da parola hatalı.")).toBeVisible();
});
