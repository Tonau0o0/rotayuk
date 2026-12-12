# RotaYük – Akıllı Lojistik Platformu

Yazılım Doğrulama ve Geçerleme (2026–2027 Güz) final projesi, **geliştirici ve QA ekibi** deposu. Yük sahipleri ile taşıyıcıları buluşturur; uyumluluk denetimi, mola duraklı rota, radar uyarısı, canlı takip ve kodla teslim içerir. Gereksinimler işveren ekibinden gelmiştir (`01_Requirements/`).

**Sürüm:** `main`, v1.1'dir. İlk sürüm `v1.0` etiketindedir; sonuçların özeti: [`VV_Summary_Report.pdf`](08_Final_Assessment/VV_Summary_Report.pdf).

**Ekip:** Tunahan Karabulut (2212721024, [Tonau0o0](https://github.com/Tonau0o0)) · Eray Selçuk ERNA (2212729006, [Foq-XIII](https://github.com/Foq-XIII))

## Hızlı kurulum

Gerekenler: Node.js 24 ve Git. Docker gerekmez; PostgreSQL bağımlılıklarla birlikte gelir.

```bash
git clone https://github.com/Tonau0o0/rotayuk.git
cd rotayuk/03_Application
npm install
cp .env.example .env      # PowerShell: Copy-Item .env.example .env
```

`.env` içindeki `AUTH_SECRET` değerini rastgele bir metinle değiştirin. Sonra **birinci terminalde** veritabanını açın ve açık bırakın:

```bash
npm run db:local
```

**İkinci terminalde** şemayı ve demo verisini yükleyip uygulamayı başlatın:

```bash
npm run db:deploy
npm run db:seed           # dikkat: mevcut uygulama verisini siler
npm run build
npm start                 # http://localhost:3000
```

**v1.0'dan v1.1'e geçerken** `npm install`, `npm run db:deploy` ve `npm run build` yeterlidir; veriniz korunur.

Docker tercih ederseniz `npm run db:local` yerine `npm run db:up` kullanın.

## Demo hesaplar

Tüm parolalar: **`Rota1234`** (sentetik veri, yalnız yerel kullanım)

| E-posta | Rol | Araç / not |
|---|---|---|
| `admin@rotayuk.test` | Yönetici | Araç doğrulama, acil iptal, radar denetimi |
| `yuk1@rotayuk.test` | Yük sahibi | Gıda yükleri, Isparta çıkışlı |
| `yuk2@rotayuk.test` | Yük sahibi | İnşaat ve dökme yük |
| `yuk3@rotayuk.test` | Yük sahibi | Tehlikeli madde (ADR) |
| `sofor1@rotayuk.test` | Taşıyıcı | Frigorifik 24 t |
| `sofor2@rotayuk.test` | Taşıyıcı | Tenteli 18 t |
| `sofor3@rotayuk.test` | Taşıyıcı | ADR 20 t ve damperli 30 t |

İki rolü aynı anda denemek için ikinci hesabı gizli pencerede açın. GPS olmayan bilgisayarda konum paylaşımı için sevkiyat sayfasındaki **simülasyon** seçeneğini kullanın.

## Testler

Veritabanı açıkken `03_Application/` içinde çalıştırın.

| Komut | Ne yapar |
|---|---|
| `npm run lint` · `npm run typecheck` | Statik denetim |
| `npm test` | Birim testleri (veritabanı gerekmez) |
| `npm run test:integration` | API + PostgreSQL (`rotayuk_test` kendiliğinden oluşur) |
| `npm run build` ardından `npm run test:system` | Playwright sistem testleri (kurulu Chrome gerekir) |
| `npm run coverage:full -- <etiket>` | Birleşik kapsam; sonunda `npm run build` yeniden çalıştırılmalı |
| `node scripts/static-metrics.mjs <etiket>` | LOC, karmaşıklık, kod kokusu, tekrar, `npm audit` |
| `node scripts/persistence-run.mjs <çıktı.json>` | Yeniden başlatma sonrası kalıcılık (Windows); **veritabanını yeniden başlatır**, önce `npm run test:system` çalışmış olmalı |

**Performans (k6):** `npm run db:seed` ve `npm run seed:perf` ile 1.000 ilan yükleyin. Uygulamayı `ROUTING_PROVIDER=fallback` ile 3200 portunda başlatın, sonra `k6 run tests/perf/search.js` ve `k6 run tests/perf/route.js`. Kamuya açık OSRM sunucusuna yük testi yapmayın (A-10).

## Sürümler

Next.js 16.5 · React 19.3 · Prisma 7.10 · PostgreSQL 17 (Docker/CI) veya `embedded-postgres` · Auth.js 5 beta · Zod 4 · Vitest 5 · Playwright 1.66 · ESLint 10 + SonarJS 4 · k6 2.4

## Belgeler

| Dizin | İçerik |
|---|---|
| [`01_Requirements/`](01_Requirements) | İşveren belgeleri: Vision, SRS, User Stories, Use Cases, Requirements Review |
| [`02_Test_Planning/`](02_Test_Planning) | Test planı, risk analizi, test durumları ve yürütme günlüğü, izlenebilirlik matrisi |
| [`03_Application/`](03_Application) | Uygulama, testler, betikler |
| [`04_Static_Verification/`](04_Static_Verification) | Statik analiz raporu; kod inceleme raporu (PR #1, #6, #8: bulgular, yanıtlar, onaylar) |
| [`05_Dynamic_Testing/`](05_Dynamic_Testing) | Birim, entegrasyon, sistem raporları; ham sonuçlar, ekran görüntüleri, kapsam |
| [`06_Validation/`](06_Validation) | İşverenin UAT raporu, geri bildirimi ve kullanılabilirlik formu; geliştirici yanıtları |
| [`07_Defect_Management/`](07_Defect_Management) | Hata kayıtları, değişiklik talepleri (CR-01, CR-02), regresyon raporu |
| [`08_Final_Assessment/`](08_Final_Assessment) | Kalite metrikleri, V&V özeti, yapay zekâ beyanı, bireysel katkılar |

Güncel durum ve kalan insan işleri: [`DURUM.md`](DURUM.md). Belgeler `docs-src/` ve `tools/docs/data/` kaynaklarından üretilir: `cd tools/docs && npm install && npm run xlsx && npm run pdf`.

## Bilinen sınırlar

- Konaklama ve radar noktaları **sentetiktir** (`source = SYNTHETIC`); gerçek radar servisi yerine depo içi sahte servis kullanılır.
- Rota süreleri OSRM'nin binek araç profiline göredir.
- Yalnız belgeleri doğrulanmış araçla teklif verilebilir; Eşleşti veya Yolda durumundaki araç yeni sevkiyata atanamaz (CR-02).
- Bilinen riskler ve açık işler: V&V özeti Bölüm 5. Hata kayıtları: [GitHub Issues](https://github.com/Tonau0o0/rotayuk/issues).
