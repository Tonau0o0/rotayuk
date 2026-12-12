> **Not:** Bu dosya, RotaYük isterleri gelmeden önce geliştirilen "BoşKapasite" prototipinin notlarıdır; geçerli yönerge depo kökündeki `CLAUDE.md` dosyasıdır.

# Lojistik Optimizasyon Sistemi (Boş Kapasite Paylaşım Platformu)

## Amaç
Yük araçları çoğu zaman yarı boş gidiyor. Bu platformda taşıyıcı, aracındaki **boş alanı** ilan eder ("İstanbul → Ankara, 12 Aralık, 8 m³ / 2.000 kg boş"). Yükü olan kişi ya da firma bu alanı bulur, **rezerve eder** ve taşıyıcı onaylayınca yük o boş alana yerleşir. Hedef boş dönüşleri azaltmak, taşıyıcıya ek gelir sağlamak ve yük sahibine daha ucuz taşıma sunmak.

## Kullanıcı Rolleri
| Rol | Ne yapar |
|---|---|
| **Taşıyıcı (Carrier)** | Bireysel kamyoncu ya da birkaç araçlı işletme olabilir. Herkese açık bir profili vardır. Araç ekler (fotoğraflı), boş kapasite ilanı açar, gelen rezervasyon taleplerini onaylar ya da reddeder, sefer durumunu günceller |
| **Yük Sahibi (Shipper)** | İlan arar ve filtreler, yük bilgisini girip rezervasyon talebi gönderir, durumu takip eder |
| **Admin** | Kullanıcıları ve ilanları yönetir, şikayetleri inceler |

## Temel Akış
1. Taşıyıcı kayıt olur ve aracını ekler (tip, toplam hacim m³, max ağırlık kg, kasa ölçüleri).
2. Taşıyıcı **Kapasite İlanı** açar: çıkış ve varış şehri, tarih ve saat aralığı, boş hacim, boş ağırlık, fiyat (m³ başına, kg başına ya da sabit), kabul edilen yük tipleri.
3. Yük sahibi rota, tarih, hacim ve ağırlığa göre arama yapar. Sistem uygun ilanları **eşleşme skoruna** göre sıralar.
4. Yük sahibi yükünü tanımlar (hacim, ağırlık, ölçüler, tip, kırılabilir mi) ve **Rezervasyon Talebi** gönderir.
5. Taşıyıcı talebi **onaylar** ya da **reddeder**. Onaylanınca ilanın kalan kapasitesi düşer.
6. Sefer durumu güncellenir: `ONAYLANDI → YÜKLENDİ → YOLDA → TESLİM EDİLDİ`.
7. Teslimden sonra **sadece yük sahibi taşıyıcıyı** puanlar (1–5 ve yorum). Yük sahibi müşteridir, puanlanmaz.

## Veri Modeli (taslak)
- **User**: id, ad, email, telefon, rol (CARRIER / SHIPPER / ADMIN), şifre hash, puan ortalaması
- **Vehicle**: id, carrierId, plaka, tip (TIR, kamyon, kamyonet, panelvan), toplamHacimM3, maxAgirlikKg, uzunluk/genişlik/yükseklik
- **CapacityListing**: id, vehicleId, carrierId, kalkisSehir, varisSehir, (opsiyonel ara duraklar), kalkisTarihi, varisTarihi, bosHacimM3, bosAgirlikKg, kalanHacimM3, kalanAgirlikKg, fiyatTipi, fiyat, kabulEdilenYukTipleri, durum (AKTIF / DOLU / IPTAL / TAMAMLANDI)
- **Booking**: id, listingId, shipperId, yukHacimM3, yukAgirlikKg, yukTipi, aciklama, teklifFiyat, durum (BEKLEMEDE / ONAYLANDI / REDDEDILDI / IPTAL / YUKLENDI / YOLDA / TESLIM_EDILDI), createdAt
- **Review**: id, bookingId, yazanId, hedefId, puan (1–5), yorum
- **Notification**: id, userId, tip, mesaj, okundu

## Kritik İş Kuralları
- Rezervasyon onaylanırken kalan hacim ve ağırlık **ikisi birden** yetmeli. Aksi halde onay reddedilir.
- **Overbooking olmamalı**: onay işlemi tek bir DB transaction içinde ve satır kilidiyle (`SELECT ... FOR UPDATE` ya da optimistic locking) yapılmalı.
- Kalan kapasite sıfıra ya da çok küçük bir eşiğin altına düşünce ilan otomatik olarak `DOLU` olur.
- Bekleyen talepler kapasiteden düşülmez, sadece onaylananlar düşülür.
- Taşıyıcı sadece kendi ilanının taleplerini görür ve yönetir. Yük sahibi sadece kendi rezervasyonlarını görür.
- Geçmiş tarihli ilana rezervasyon yapılamaz.

## Eşleşme Skoru (MVP)
Basit ve ağırlıklı bir puan:
- Rota uyumu (aynı çıkış ve varış şehri = tam puan; ileride ara durak ve sapma mesafesi eklenecek)
- Tarih yakınlığı (istenen tarihe uzaklık)
- Kapasite uyumu (yük ilanın kalan kapasitesine sığıyor mu, ne kadar iyi dolduruyor)
- Fiyat
- Taşıyıcı puanı

İleride eklenecekler: harita tabanlı rota sapması (OSRM ya da Google Directions), birden fazla yükü tek araca yerleştirme (bin packing), dinamik fiyat.

## Teknik Yığın (önerilen)
- **Frontend + Backend**: Next.js (App Router) + TypeScript
- **DB**: PostgreSQL + Prisma ORM
- **Auth**: NextAuth (Auth.js), email + şifre ile
- **UI**: Tailwind CSS + shadcn/ui
- **Validasyon**: Zod
- **Test**: Vitest (iş kuralları), Playwright (ana akış)
- **Geliştirme ortamı**: Docker Compose ile Postgres

## Sayfalar (MVP)
- `/` : landing page ve hızlı arama kutusu
- `/login`, `/register` : kayıtta rol seçimi
- `/listings` : ilan arama ve filtreleme (rota, tarih, min hacim, min ağırlık)
- `/listings/[id]` : ilan detayı ve rezervasyon formu
- `/carrier/vehicles` : araçlarım
- `/carrier/listings` : ilanlarım ve yeni ilan
- `/carrier/bookings` : gelen talepler (onay / red)
- `/shipper/bookings` : rezervasyonlarım ve durum takibi
- `/admin` : basit yönetim paneli

## API (REST, Next.js route handlers)
- `POST /api/vehicles`, `GET /api/vehicles`
- `POST /api/listings`, `GET /api/listings?from=&to=&date=&minVolume=&minWeight=`, `GET /api/listings/:id`, `PATCH /api/listings/:id`
- `POST /api/bookings`, `GET /api/bookings`
- `POST /api/bookings/:id/approve`, `POST /api/bookings/:id/reject`, `POST /api/bookings/:id/cancel`
- `PATCH /api/bookings/:id/status`
- `POST /api/reviews`

## Kapsam Dışı (şimdilik)
Online ödeme, canlı GPS takibi, mobil uygulama, faturalandırma, sigorta. Bunlar sonraki fazlarda gelecek.

## Kod Kuralları
- Arayüz dili Türkçe. Kod, değişken ve tablo isimleri İngilizce.
- Tüm girdiler Zod ile doğrulanır. Yetki kontrolü her API'de sunucu tarafında yapılır.
- İş kuralları (kapasite hesabı, skor, durum geçişleri) `src/lib/domain/` altında, saf ve test edilebilir fonksiyonlar olarak tutulur.
- Seed script'i örnek taşıyıcılar, araçlar, ilanlar (Türkiye şehirleri) ve yük sahipleri oluşturur.

## Mimari Kararlar (MVP uygulaması, 2026-12-10)
- **Sürümler:** Next.js 16 (App Router, `proxy.ts` = eski middleware), Prisma 7 (`prisma-client` generator → `src/generated/prisma`, `@prisma/adapter-pg`, bağlantı `prisma.config.ts`'te), Auth.js v5 beta (Credentials + JWT), Zod 4, Tailwind 4, shadcn/ui (radix-nova).
- **`cacheComponents` kapalı:** tüm sayfalar oturuma ve canlı kapasiteye bağlı; klasik dinamik render tercih edildi.
- **Enum'lar İngilizce, birebir eşleme:** ACTIVE/FULL/CANCELLED/COMPLETED = AKTIF/DOLU/IPTAL/TAMAMLANDI; PENDING/APPROVED/REJECTED/CANCELLED/LOADED/IN_TRANSIT/DELIVERED = BEKLEMEDE/…/TESLIM_EDILDI. Türkçe etiketler `src/lib/labels.ts`.
- **Katmanlar:** `src/lib/domain` (saf, framework'süz, hem client hem server) → `src/server/services` (Prisma + transaction, `Actor` alır, next-auth'a bağımlı değil) → `src/app/api` (ince: auth + Zod + servis çağrısı). Sayfalar servisleri doğrudan çağırır; mutasyonlar client'tan API'ye gider.
- **Kilitleme:** onay/iptal/durum değişimi tek transaction; kilit sırası **önce ilan, sonra rezervasyon** (`src/server/services/locks.ts`). Ek koruma: koşullu `updateMany` + DB `CHECK` kısıtları (migration `init`).
- **Kapasite:** hacim `DECIMAL(10,2)` m³, ağırlık `INT` kg; domain 2 ondalığa yuvarlar. DOLU eşiği: `< 0.05 m³` veya `< 10 kg`. Onaydan sonra artık sığmayan bekleyen talepler otomatik reddedilir. Onaylı rezervasyon iptali kapasiteyi iade eder (DOLU → AKTIF); YÜKLENDİ'den sonra iptal yok.
- **Eşleşme skoru:** rota %35, tarih %20 (7 günde lineer düşüş), kapasite %20 (sığmazsa 0, doluluk oranı arttıkça yüksek), fiyat %15 (en ucuz = 1), puan %10 (puansız = 0.6). Arama: rota/ara durak, tarih penceresi [-3, +7] gün, min hacim/ağırlık ve yük tipi sert filtre; sonra skor sıralaması.
- **FIXED fiyat:** rezervasyon başına sabit ücret.
- **Yetki:** proxy JWT ile kaba yönlendirme yapar; her sayfa/API kullanıcıyı DB'den tekrar doğrular (pasif kullanıcı anında erişimini kaybeder). Başkasının kaydına erişim 404 döner.
- **Saat dilimi:** gösterim `Europe/Istanbul`; arama tarihi `YYYY-MM-DD` Türkiye günü olarak yorumlanır; form tarih-saatleri tarayıcıda ISO'ya çevrilir.
- **Docker'sız geliştirme:** `npm run db:local` (embedded-postgres, `.pgdata/`).

### Faz 2 kararları (2026-12-10)
- **Puanlama tek yönlü:** `resolveReviewTarget` sadece yük sahibini yazar kabul eder (`REVIEW_NOT_ALLOWED`), `POST /api/reviews` sadece SHIPPER. Booking DTO'sundaki yük sahibi özetinde puan alanı yok (`ShipperContactDto`). Veri temizliği migration `one_way_reviews`'te.
- **Zaman aralıkları yarı açık `[başlangıç, bitiş)`** (`src/lib/domain/time-range.ts`): uç uca aralıklar çakışmaz; sıfır uzunluklu ilan bir an olarak ele alınır. İlan aracı `[departureAt, arrivalAt)` boyunca meşgul eder.
- **"Taahhüt edilmiş yük"** = APPROVED / LOADED / IN_TRANSIT rezervasyon. Bu yükü olan ilanla çakışan block reddedilir.
- **Açık ilan** = ACTIVE / FULL / INACTIVE (`OPEN_LISTING_STATUSES`); aynı aracın açık ilanları birbiriyle ve block'larla çakışamaz. INACTIVE ilan iptal edilebilir, tamamlanamaz; fiyat/not düzenlenebilir.
- **Aynı aracın block'ları birbiriyle çakışamaz** (spec'te yoktu; geri açma mantığını basitleştirir). Block en fazla 365 gün, bitişi gelecekte olmalı; başlangıç geçmişte olabilir.
- **Erken bitir:** başlamış block'un bitişi şimdiye çekilir; henüz başlamamışsa (now ≤ startAt) silinir; bitmişse `BLOCK_ALREADY_ENDED`. PATCH gövdesi `{ action: "END_NOW" }`.
- **Geri açma:** block değişince aracın INACTIVE ilanları kalan block'lara göre yeniden hesaplanır (`planListingRestoration`): hâlâ çakışan INACTIVE kalır (until/sebep güncellenir), kalkışı gelecekte olan ACTIVE (kapasite tükenmişse FULL) olur, kalkışı geçmiş olan dokunulmaz. İlan→block bağlantısı tutulmaz; durum her seferinde takvimden türetilir. Doğal biten block için iş gerekmez (çakışan ilanın kalkışı zaten geçmiştir).
- **Kilit sırası genişletildi:** araç → ilan(lar) (aracın açık ilanları id sırasıyla) → rezervasyon → kullanıcı. `createListing`, block komutları ve fotoğraf komutları önce aracı kilitler; onay/iptal hâlâ ilan → rezervasyon. Onay ile block yarışında tek kazanan olduğu entegrasyon testiyle doğrulandı.
- **Araç anlık durumu** ilan/block satırlarından türetilir (saklanmaz): Seferde = ACTIVE/FULL, `departureAt ≤ now < arrivalAt`, taahhüt edilmiş yük var; Kullanım dışı = block `now`'ı kapsıyor. Öncelik: Seferde.
- **Doluluk:** `1 - kalan/boş` (hacim ve ağırlık ayrı, kartta büyüğü). **Tamamlanan sefer** = COMPLETED ilan ya da varışı geçmiş ve en az bir DELIVERED rezervasyonu olan ACTIVE/FULL ilan. Profil ortalaması bunların ortalaması; yoksa gösterilmez.
- **Görünen ad** = `companyName` yoksa `name` (`displayName`, `carrierSummarySelect`). Profil düzenleme tam değiştirmedir (boş alan = null). Yorumlarda yük sahibi adı kısaltılır ("Emre Ç.").
- **İletişim bilgisi** profilde sadece: taşıyıcının kendisi, admin, ya da o taşıyıcıyla APPROVED/LOADED/IN_TRANSIT/DELIVERED rezervasyonu olan yük sahibi.
- **Yükleme:** `StorageService` (`src/server/storage`) + `LocalDiskStorage` (`uploads/`, `UPLOAD_DIR`). Anahtar `<uuid>.webp` (regex ile doğrulanır, path traversal yok, üzerine yazma yok). Dosya önce yazılır, DB satırı araç kilidiyle transaction'da eklenir; transaction düşerse dosya silinir, satır silinince dosya commit sonrası silinir. `/api/uploads/[key]` herkese açık, `immutable` cache. Tek kapak kuralı serviste araç kilidiyle sağlanır (kısmi unique index Prisma şemasında ifade edilemediği için eklenmedi).
- **Görseller** `next/image` ile `unoptimized` gösterilir (zaten WebP ve boyutlandırılmış).
- **İlan kartı** "stretched link" kullanır (kart içinde ayrı taşıyıcı linki için iç içe `<a>` olmaz).
## Faz 2: Taşıyıcı Profili, Araç Fotoğrafları ve Müsaitlik (2026-12-10)

### Puanlama (değişti)
- Sadece **yük sahibi → taşıyıcı** puanlaması var. Taşıyıcı yük sahibini puanlayamaz (domain + API + UI).
- Yük sahiplerinin puanı gösterilmez. Taşıyıcının gelen talepler ekranındaki yük sahibi yıldızı kaldırılır.
- Mevcut veride hedefi yük sahibi olan değerlendirmeler silinir ve yük sahiplerinin puan alanları sıfırlanır.

### Herkese açık taşıyıcı profili: `/carriers/[id]`
Sadece taşıyıcıların profili vardır. Sayfa yukarıdan aşağıya:
1. **Başlık:** firma/görünen ad, logo (opsiyonel), şehir, kısa tanıtım, üyelik tarihi, ortalama puan ve puan sayısı, tamamlanan sefer sayısı.
2. **Araç filosu:** her araç bir kart. Kapak fotoğrafı (+ galeri), tip, plaka, toplam hacim (m³), maks. ağırlık (kg), kasa ölçüleri ve **anlık durum rozeti**:
   - `Müsait`
   - `Seferde · 16 Ara 18:00'e kadar` (kalkışı geçmiş, varışı gelmemiş ve onaylı yükü olan bir ilanı var)
   - `Kullanım dışı · 20 Ara'ya kadar (Kiralandı)` (aktif bir müsait-değil kaydı var)
3. **İlanlar:** aktif ve yaklaşan ilanlar (rota, `kalkış → tahmini varış` tarih aralığı, fiyat, **doluluk oranı %** ve hacim/ağırlık çubukları). Altında son tamamlanan seferler (sadece özet).
4. **Yorumlar:** yük sahiplerinin puan ve yorumları (en yeni üstte).
- Telefon ve e-posta herkese gösterilmez; sadece o taşıyıcıyla onaylı rezervasyonu olan yük sahibine gösterilir.
- İlan kartlarında, ilan detayında ve rezervasyon kartlarında taşıyıcı adı bu profile link verir.

### Profil düzenleme: `/carrier/profile`
Görünen ad / firma adı, şehir, tanıtım (≤ 500 karakter), logo yükleme. Profil önizlemesine link.

### Araç fotoğrafları
- Araç başına en fazla 5 fotoğraf, biri kapak. Sadece JPEG/PNG/WebP, ≤ 5 MB.
- Sunucuda `sharp` ile yeniden kodlanır (en fazla 1600 px, WebP), EXIF/konum verisi silinir. Dosya adı rastgele üretilir; kullanıcının verdiği ad kullanılmaz.
- Depolama bir `StorageService` arayüzü arkasında: geliştirmede yerel `uploads/` klasörü (git'e girmez) ve `/api/uploads/[key]` route'u ile servis edilir. İleride S3'e geçilebilir.
- Fotoğrafı sadece aracın sahibi ekler, siler ya da kapak yapar.

### Araç müsaitliği (müsait-değil kayıtları)
- Yeni tablo **VehicleBlock**: id, vehicleId, startAt, endAt, reason (`RENTED` Kiralandı / `MAINTENANCE` Bakımda / `OTHER` Diğer), note, createdAt.
- Taşıyıcı `/carrier/vehicles` ekranından bir araca "Kullanım dışı işaretle" der: başlangıç, bitiş, sebep. Erken bitirme (bitişi şimdiye çekme) ve silme de var.
- Kurallar:
  - Kayıt, aracın **onaylı ya da yolda** rezervasyonu olan bir ilanıyla çakışıyorsa reddedilir (taahhüt edilmiş yük bırakılamaz). Hata mesajı çakışan ilanı söyler.
  - Çakışan **ACTIVE/FULL** ilanlar (onaylı yükü olmayan) yeni durum **`INACTIVE`** (Kullanılamıyor) olur ve `inactiveUntil = endAt`, `inactiveReason` alanları doldurulur. Bekleyen talepleri otomatik reddedilir ("Araç bu tarihlerde kullanılamıyor"), yük sahiplerine bildirim gider.
  - `INACTIVE` ilanlar aramada çıkmaz. Profilde ve ilan detayında "Şu anda kullanılamıyor · 20 Ara'ya kadar kullanımda" olarak gri görünür; rezervasyon formu kapalıdır.
  - Kayıt erken bitirilir ya da silinirse, kalkışı hâlâ gelecekte olan `INACTIVE` ilanlar tekrar `ACTIVE` (kapasite tamamen boşsa) olur.
  - Araç bir müsait-değil aralığındaysa o aralıkla çakışan **yeni ilan açılamaz**.
- **Aynı araç aynı anda iki yerde olamaz:** bir aracın `[kalkış, varış]` aralığı, aynı aracın başka bir ACTIVE/FULL/INACTIVE ilanıyla çakışamaz.
- Durum enum eşlemesi güncellenir: `INACTIVE` = KULLANILAMIYOR.

### Doluluk oranı
- İlan doluluğu: `1 - kalan / boş` (hacim ve ağırlık ayrı ayrı); kartta büyük olan yüzde olarak gösterilir.
- Profil başlığındaki ortalama doluluk: tamamlanan seferlerin ortalaması (yeni taşıyıcıda gösterilmez).

### Yeni / değişen API
- `GET /api/carriers/:id` (herkese açık profil DTO'su)
- `PATCH /api/carrier/profile`, `POST /api/carrier/profile/logo`
- `POST /api/vehicles/:id/photos`, `DELETE /api/vehicles/:id/photos/:photoId`, `PATCH /api/vehicles/:id/photos/:photoId` (kapak yap)
- `GET|POST /api/vehicles/:id/blocks`, `PATCH|DELETE /api/vehicles/:id/blocks/:blockId`
- `GET /api/uploads/[key]`
- `POST /api/reviews` sadece SHIPPER.

### Veri modeli eklemeleri
- **User**: companyName?, city?, bio?, logoKey?
- **VehiclePhoto**: id, vehicleId, storageKey, isCover, sortOrder, createdAt
- **VehicleBlock**: yukarıda
- **CapacityListing**: status'a `INACTIVE`, inactiveUntil?, inactiveReason?
