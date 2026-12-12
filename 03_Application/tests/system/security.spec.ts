import { expect, test, type APIRequestContext } from "./test";
import { createLoad, createShipment, evidence, signIn } from "./helpers";

type Role = "shipper" | "carrier" | "admin";
type Method = "get" | "post" | "patch";
const ALL: Role[] = ["shipper", "carrier", "admin"];

/** Korumalı uç noktaların tamamı ve izinli roller (src/app/api). */
const PROTECTED: [Method, string, Role[]][] = [
  ["get", "/api/loads", ALL],
  ["post", "/api/loads", ["shipper"]],
  ["get", "/api/loads/x", ALL],
  ["patch", "/api/loads/x", ["shipper"]],
  ["post", "/api/loads/x/publish", ["shipper"]],
  ["post", "/api/loads/x/cancel", ["shipper"]],
  ["get", "/api/vehicle-listings", ALL],
  ["post", "/api/vehicle-listings", ["carrier"]],
  ["post", "/api/vehicle-listings/x/cancel", ["carrier"]],
  ["get", "/api/vehicles", ["carrier"]],
  ["post", "/api/vehicles", ["carrier"]],
  ["patch", "/api/vehicles/x", ["carrier"]],
  ["get", "/api/offers", ["shipper", "carrier"]],
  ["post", "/api/offers", ["shipper", "carrier"]],
  ["post", "/api/offers/x/accept", ["shipper", "carrier"]],
  ["get", "/api/shipments/x", ALL],
  ["post", "/api/shipments/x/start", ["carrier"]],
  ["post", "/api/shipments/x/deliver", ["carrier"]],
  ["post", "/api/shipments/x/cancel", ALL],
  ["post", "/api/shipments/x/delays", ["carrier"]],
  ["post", "/api/shipments/x/reviews", ["shipper", "carrier"]],
  ["get", "/api/shipments/x/location", ["shipper"]],
  ["post", "/api/shipments/x/location", ["carrier"]],
  ["post", "/api/routes", ["carrier"]],
  ["post", "/api/radar-reports", ["carrier"]],
  ["get", "/api/notifications", ALL],
  ["post", "/api/notifications/read", ALL],
  ["patch", "/api/admin/vehicles/x", ["admin"]],
  ["patch", "/api/admin/users/x", ["admin"]],
  ["patch", "/api/admin/radar-points/x", ["admin"]],
];

const status = async (client: APIRequestContext, method: Method, url: string, headers?: Record<string, string>) =>
  (await client[method](url, { ...(method === "get" ? {} : { data: {} }), headers })).status();

test("TC-N-03 NFR-03: tokensız ve değiştirilmiş token ile tüm uç noktalar 401", async ({ browser, playwright, baseURL }) => {
  const anonymous = await playwright.request.newContext({ baseURL });
  const page = await signIn(browser, "carrier");
  const cookie = (await page.context().cookies()).find((c) => c.name.includes("session-token"))!;
  const [header, , iv, body, tag] = cookie.value.split(".");
  const flipped = (body[0] === "A" ? "B" : "A") + body.slice(1);
  const tampered = {
    "gövdesi değiştirilmiş": [header, "", iv, flipped, tag].join("."),
    "imzasız (alg none)": `${Buffer.from('{"alg":"none"}').toString("base64url")}.${Buffer.from('{"id":"x","role":"ADMIN"}').toString("base64url")}.`,
  };
  let checks = 0;
  for (const [method, url] of PROTECTED) {
    expect(await status(anonymous, method, url), `anonim ${method} ${url}`).toBe(401);
    for (const [label, value] of Object.entries(tampered)) {
      expect(await status(anonymous, method, url, { Cookie: `${cookie.name}=${value}` }), `${label} ${method} ${url}`).toBe(401);
      checks++;
    }
    checks++;
  }
  // Kontrol: bozulmamış çerezin aynı yolla çalıştığı, yani 401'in çerez biçiminden kaynaklanmadığı.
  expect(await status(anonymous, "get", "/api/vehicles", { Cookie: `${cookie.name}=${cookie.value}` })).toBe(200);
  test.info().annotations.push({ type: "ölçüm", description: `${checks} istek, tamamı 401` });
  await anonymous.dispose();
});

test("TC-N-03 NFR-03: yetkisiz roller 403", async ({ browser }) => {
  let checks = 0;
  for (const role of ALL) {
    const page = await signIn(browser, role);
    for (const [method, url, allowed] of PROTECTED.filter(([, , roles]) => !roles.includes(role))) {
      expect(await status(page.request, method, url), `${role} ${method} ${url} (izinli: ${allowed.join(", ")})`).toBe(403);
      checks++;
    }
  }
  test.info().annotations.push({ type: "ölçüm", description: `${checks} istek, tamamı 403` });
});

test("TC-N-03 IDOR: başkasının sevkiyatına ve ilanına erişilemez", async ({ browser }) => {
  const [shipper, carrier] = [await signIn(browser, "shipper"), await signIn(browser, "carrier")];
  const [otherShipper, otherCarrier] = [await signIn(browser, "otherShipper"), await signIn(browser, "otherCarrier")];
  const { id, load, deliveryCode } = await createShipment(shipper, carrier, { departed: true });
  const base = `/api/shipments/${id}`;
  const attempts: [APIRequestContext, Method, string, object?][] = [
    [otherShipper.request, "get", base],
    [otherShipper.request, "get", `${base}/location`],
    [otherShipper.request, "post", `${base}/cancel`],
    [otherShipper.request, "post", `${base}/reviews`, { rating: 1 }],
    [otherCarrier.request, "get", base],
    [otherCarrier.request, "get", `${base}/location`],
    [otherCarrier.request, "post", `${base}/location`, { lat: 39, lng: 30 }],
    [otherCarrier.request, "post", `${base}/deliver`, { code: deliveryCode }],
    [otherCarrier.request, "post", `${base}/delays`, { reason: "ARIZA", minutes: 60 }],
    [otherCarrier.request, "post", `${base}/start`],
    [otherShipper.request, "post", `/api/loads/${load.id}/cancel`],
  ];
  for (const [client, method, url, data] of attempts) {
    const response = await client[method](url, method === "get" ? {} : { data: data ?? {} });
    expect(response.status(), `${method} ${url}`).toBe(403);
    expect(await response.text()).not.toContain(deliveryCode);
  }
  expect((await (await shipper.request.get(base)).json()).status).toBe("YOLDA");
});

test("TC-N-03 SQLi: filtre parametreleri sorguyu etkilemez", async ({ browser }) => {
  const page = await signIn(browser, "carrier");
  const total = async (query: string) => (await (await page.request.get(`/api/loads?${query}`)).json()).total;
  const before = await total("");
  const payloads = ["' OR '1'='1", "Isparta'; DROP TABLE \"LoadListing\"; --", "1 UNION SELECT * FROM \"User\""];
  for (const payload of payloads) {
    for (const field of ["from", "to", "bodyType", "minTon", "maxTon", "minRating", "dateFrom", "page"]) {
      const response = await page.request.get(`/api/loads?${field}=${encodeURIComponent(payload)}`);
      expect(response.status(), `${field}=${payload}`).toBe(400);
      expect(await response.text()).not.toMatch(/prisma|syntax|SELECT/i);
    }
  }
  expect(await total("")).toBe(before);
});

test("TC-N-03 XSS: yorum ve ilan açıklamasındaki betik metin olarak görünür", async ({ browser }) => {
  const [shipper, carrier] = [await signIn(browser, "shipper"), await signIn(browser, "carrier")];
  const payload = `<script>window.__xss=1</script><img src=x onerror="window.__xss=1">`;
  const dialogs: string[] = [];
  carrier.on("dialog", (d) => (dialogs.push(d.message()), d.dismiss()));

  const load = await createLoad(shipper, { notes: payload });
  await carrier.goto(`/loads/${load.id}`);
  await expect(carrier.getByText(payload)).toBeVisible();
  expect(await carrier.evaluate(() => "__xss" in window)).toBe(false);

  const shipment = await createShipment(shipper, carrier, { departed: true });
  await carrier.request.post(`/api/shipments/${shipment.id}/deliver`, { data: { code: shipment.deliveryCode } });
  await shipper.request.post(`/api/shipments/${shipment.id}/reviews`, { data: { rating: 3, comment: payload } });
  await carrier.goto(shipment.url);
  await expect(carrier.getByText(payload)).toBeVisible();
  expect(await carrier.evaluate(() => "__xss" in window)).toBe(false);
  expect(dialogs).toEqual([]);
  await carrier.getByTestId("reviews").scrollIntoViewIfNeeded();
  await evidence(carrier, "TC-N-03-xss");
});

test("TC-N-03 BUG-01: sayfa yüklenirken çıkış yapılınca oturum kapanır (5 tekrar)", async ({ browser }) => {
  test.fail(true, "Bilinen hata BUG-01: yoldaki ön-yükleme yanıtları oturum çerezini geri yazar");
  const alive: number[] = [];
  for (let round = 1; round <= 5; round++) {
    const page = await signIn(browser, "carrier");
    await page.goto("/loads", { waitUntil: "commit" });
    await page.getByRole("button", { name: "Çıkış yap" }).click();
    await expect(page.locator("header").getByRole("link", { name: "Giriş" })).toBeVisible();
    await page.waitForTimeout(1_500);
    if ((await page.request.get("/api/vehicles")).status() !== 401) alive.push(round);
    await page.context().close();
  }
  expect(alive, "oturumu açık kalan turlar").toEqual([]);
});

test("SRS Bölüm 7: hata yanıtları standart JSON, yığın izi yok", async ({ request }) => {
  const response = await request.post("/api/register", { headers: { "Content-Type": "application/json" }, data: "{bozuk" });
  expect(response.status()).toBe(400);
  expect(Object.keys((await response.json()).error)).toEqual(expect.arrayContaining(["code", "message"]));
  expect(await response.text()).not.toMatch(/at .+\.(ts|js)|stack/);
});
