# BoşKapasite — Boş Kapasite Paylaşım Platformu (MVP)

Taşıyıcılar araçlarındaki **boş alanı** ilan eder, yük sahipleri bu alanı **rezerve eder**. Taşıyıcı onaylayınca kapasite ilandan düşer; kapasite bitince ilan otomatik **DOLU** olur.

**Faz 2:** herkese açık taşıyıcı profili (`/carriers/[id]`), araç fotoğrafları, araç müsaitliği ("Kullanım dışı" kayıtları → çakışan ilanlar **KULLANILAMIYOR**), doluluk oranı ve tek yönlü puanlama (sadece yük sahibi → taşıyıcı).

**Yığın:** Next.js 16 (App Router) · TypeScript · Tailwind CSS 4 · shadcn/ui · PostgreSQL · Prisma 7 · Auth.js v5 · Zod 4 · sharp · Vitest

---

## Gereksinimler

- Node.js **22+** (24 ile test edildi), npm
- PostgreSQL 15+ — aşağıdaki iki yoldan biri:
  - **Docker** (önerilen): `docker compose`
  - **Docker yoksa:** projeye gömülü `embedded-postgres` (`npm run db:local`)

## Kurulum

```bash
# 1) Bağımlılıklar (postinstall Prisma Client'ı üretir)
npm install

# 2) Ortam değişkenleri
cp .env.example .env
#   AUTH_SECRET için rastgele bir değer üretin:
npx auth secret            # ya da: openssl rand -base64 32

# 3) Veritabanını başlatın (birini seçin)
npm run db:up              # Docker: postgres:17 → localhost:5432
npm run db:local           # Docker yoksa: ayrı bir terminalde açık bırakın (Ctrl+C ile durur)

# 4) Şemayı uygulayın ve demo verisini yükleyin
npm run db:deploy          # migration'ları uygular
npm run db:seed            # DİKKAT: tüm veriyi silip demo verisini yükler
```

## Çalıştırma

```bash
npm run dev                # geliştirme: http://localhost:3000
# ya da üretim modu:
npm run build && npm start
```

## Demo hesapları

Tüm hesapların şifresi: **`Demo1234!`**

| Rol | E-posta | Not |
|---|---|---|
| Taşıyıcı | `tasiyici1@demo.test` | Anadolu Lojistik — 2 araç, 4 ilan, 1 bekleyen talep |
| Taşıyıcı | `tasiyici2@demo.test` | Ege Nakliyat — 2 araç, 3 ilan, 1 bekleyen talep; kamyoneti **Kiralandı** (İzmir → Antalya ilanı Kullanılamıyor) |
| Taşıyıcı | `tasiyici3@demo.test` | Karadeniz Taşımacılık — 1 araç, 3 ilan (1'i tamamlanmış) |
| Yük sahibi | `yuksahibi1@demo.test` | Bekleyen 1 rezervasyon |
| Yük sahibi | `yuksahibi2@demo.test` | Onaylı 1 + teslim edilmiş 1 rezervasyon (Anadolu Lojistik'in iletişim bilgilerini profilde görür) |
| Yük sahibi | `yuksahibi3@demo.test` | Bekleyen 1 rezervasyon |
| Yönetici | `admin@demo.test` | `/admin` paneli |

**Hızlı demo akışı:** `yuksahibi1` ile giriş → `/listings` → İstanbul → Ankara ara → ilan detayından talep gönder → çıkış → `tasiyici1` ile giriş → *Gelen Talepler* → **Onayla** → ilanın kalan kapasitesinin düştüğünü görün → *Yüklendi → Yola çıktı → Teslim edildi* → iki taraf da puan verir.

## Komutlar

| Komut | Açıklama |
|---|---|
| `npm run dev` / `build` / `start` | Next.js |
| `npm test` | Domain birim testleri (Vitest, DB gerekmez) |
| `npm run test:integration` | Gerçek PostgreSQL'e karşı eşzamanlılık / overbooking / kullanım dışı (block) testleri |
| `npm run typecheck` / `lint` | TypeScript / ESLint |
| `npm run db:up` | Docker ile Postgres |
| `npm run db:local` | Docker'sız gömülü Postgres (`.pgdata/`) |
| `npm run db:migrate` | Yeni migration oluştur + uygula (geliştirme) |
| `npm run db:deploy` | Mevcut migration'ları uygula |
| `npm run db:seed` | Demo verisi (önce her şeyi siler) |
| `npm run db:reset` | DB'yi sıfırla + migration + seed |
| `npm run db:studio` | Prisma Studio |

## Proje yapısı

```
prisma/
  schema.prisma            # User, Vehicle, VehiclePhoto, VehicleBlock, CapacityListing, Booking, Review, Notification
  migrations/              # init (+CHECK), one_way_reviews (veri), carrier_profile_photos_blocks
  seed.ts
src/
  lib/domain/              # SAF iş kuralları + Vitest testleri
    capacity.ts            #   hacim VE ağırlık kontrolü, düşme/iade, otomatik DOLU
    booking-status.ts      #   durum makinesi + aktör yetkileri + kapasite etkisi
    matching.ts            #   eşleşme skoru (rota, tarih, kapasite, fiyat, puan)
    vehicle-availability.ts #   araç anlık durumu, block kuralları, aynı araç çakışma yasağı
    time-range.ts          #   yarı açık [başlangıç, bitiş) aralıklar
    occupancy.ts           #   doluluk oranı, tamamlanan sefer
    listing.ts pricing.ts review.ts dimensions.ts
  lib/validation/          # Zod şemaları (tüm API girdileri)
  lib/uploads.ts           # yükleme limitleri (istemci + sunucu ortak)
  server/
    services/              # Prisma ile iş akışları (transaction + satır kilidi)
    storage/               # StorageService arayüzü + LocalDiskStorage (uploads/)
    images/                # sharp: doğrula, yeniden boyutlandır, WebP, EXIF sil
    http.ts errors.ts      # tek tip JSON hata yanıtları
    session.ts             # sunucu tarafı yetki (DB'den doğrulanır)
  app/api/                 # REST route handler'lar (ince katman)
  app/…                    # sayfalar (Türkçe arayüz)
  auth.ts auth.config.ts proxy.ts
tests/integration/         # DB'ye karşı eşzamanlı onay testleri
```

## API

| Metot | Yol | Yetki |
|---|---|---|
| POST | `/api/register` | herkes |
| GET, POST | `/api/vehicles` | taşıyıcı |
| GET | `/api/listings?from=&to=&date=YYYY-MM-DD&minVolume=&minWeight=&cargoType=` | herkes — skora göre sıralı |
| POST | `/api/listings` | taşıyıcı |
| GET | `/api/listings/:id` | herkes |
| PATCH | `/api/listings/:id` | ilan sahibi (fiyat, not, iptal, tamamla) · yönetici (iptal) |
| GET | `/api/bookings` | rol bazlı kapsam |
| POST | `/api/bookings` | yük sahibi |
| POST | `/api/bookings/:id/approve` · `/reject` | ilan sahibi taşıyıcı |
| POST | `/api/bookings/:id/cancel` | yük sahibi · taşıyıcı (onaylı) · yönetici |
| PATCH | `/api/bookings/:id/status` | ilan sahibi taşıyıcı (`LOADED` → `IN_TRANSIT` → `DELIVERED`) |
| POST | `/api/reviews` | teslim edilmiş rezervasyonun **yük sahibi** (taşıyıcıyı puanlar; tek yönlü) |
| GET | `/api/carriers/:id` | herkes (iletişim bilgisi sadece onaylı rezervasyonu olan yük sahibine) |
| PATCH | `/api/carrier/profile` · POST `/api/carrier/profile/logo` | taşıyıcı (kendisi) |
| POST | `/api/vehicles/:id/photos` (multipart `file`) | araç sahibi |
| PATCH · DELETE | `/api/vehicles/:id/photos/:photoId` (`{ isCover: true }` · sil) | araç sahibi |
| GET · POST | `/api/vehicles/:id/blocks` | araç sahibi |
| PATCH · DELETE | `/api/vehicles/:id/blocks/:blockId` (`{ action: "END_NOW" }` · sil) | araç sahibi |
| GET | `/api/uploads/:key` | herkes (rastgele anahtarlı, değişmez görseller) |
| GET | `/api/notifications` · POST `/api/notifications/read` | giriş yapmış kullanıcı |
| PATCH | `/api/admin/users/:id` | yönetici |

Hata yanıtları: `{ "error": "Türkçe mesaj", "code": "INSUFFICIENT_CAPACITY", "fieldErrors"?: {...} }`

## Overbooking nasıl engelleniyor?

1. Onay tek bir `prisma.$transaction` içinde çalışır.
2. Önce **ilan**, sonra **rezervasyon** satırı `SELECT … FOR UPDATE` ile kilitlenir (sabit kilit sırası → deadlock yok). Aynı ilana gelen eşzamanlı onaylar sıraya girer.
3. Kilitten sonra okunan güncel kalan kapasite, saf `deductCapacity()` ile kontrol edilir (hacim **ve** ağırlık).
4. Güncelleme ek olarak koşullu yapılır (`remaining >= istenen`) ve veritabanında `CHECK (remaining >= 0)` kısıtı vardır.
5. Kalan kapasite eşiğin altına düşerse (`< 0.05 m³` ya da `< 10 kg`) ilan `FULL` olur; artık sığmayan bekleyen talepler otomatik reddedilir.

`npm run test:integration` bu senaryoyu gerçekten test eder: 10 talebin sığdığı bir ilana 20 eşzamanlı onay → tam 10 onay, ilan DOLU.

## Araç müsaitliği ("Kullanım dışı" kayıtları)

- Taşıyıcı `/carrier/vehicles` ekranında bir araca başlangıç–bitiş ve sebep (Kiralandı / Bakımda / Diğer) ile **Kullanım dışı** kaydı ekler; erken bitirebilir ya da silebilir.
- Kayıt, aracın **onaylı / yüklenmiş / yoldaki** yükü olan bir ilanıyla çakışırsa reddedilir (hata mesajı çakışan ilanı söyler).
- Çakışan aktif/dolu ilanlar **KULLANILAMIYOR** (`INACTIVE`) olur, bekleyen talepleri reddedilir ve yük sahiplerine bildirim gider. Bu ilanlar aramada çıkmaz; detay sayfasında "Şu anda kullanılamıyor · 20 Ara'ya kadar kullanımda" yazar.
- Kayıt bitirilince ya da silinince kalkışı hâlâ gelecekte olan ilanlar tekrar **AKTİF** olur.
- Aynı araç aynı anda iki yerde olamaz: bir aracın açık ilanları birbiriyle ve kullanım dışı kayıtlarıyla çakışamaz.
- Hepsi tek transaction'da, kilit sırası **araç → ilanlar (id sırası) → rezervasyonlar**; onay işlemleri de ilanı kilitlediği için onay ile kayıt yarışında yalnızca biri kazanır (entegrasyon testi var).

## Fotoğraf yükleme

- Araç başına en fazla 5 fotoğraf (biri kapak), taşıyıcı başına 1 logo. Sadece JPEG/PNG/WebP, en fazla 5 MB; tip, dosyanın **içeriğinden** de doğrulanır.
- Sunucuda `sharp` ile yeniden kodlanır: WebP, en uzun kenar 1600 px (logo 512 px), EXIF yönü uygulanır, **tüm metadata (EXIF/GPS) silinir**. Dosya adı rastgele üretilir (`<uuid>.webp`).
- Depolama `StorageService` arayüzünün arkasında; geliştirmede `uploads/` klasörü (git'e girmez, `UPLOAD_DIR` ile değiştirilebilir). S3'e geçmek için yeni bir implementasyon yeterli.
- Seed araçlara fotoğraf eklemez; arayüz yer tutucu gösterir. `npm run db:seed` `uploads/` klasörünü de temizler.
