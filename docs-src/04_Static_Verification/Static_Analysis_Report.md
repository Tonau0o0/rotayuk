# Statik Analiz Raporu – RotaYük

| | |
|---|---|
| **Kapsam** | `03_Application/src`; üretilen Prisma istemcisi, shadcn bileşenleri (`components/ui`) ve tip bildirim dosyaları hariç |
| **Araçlar** | ESLint 10 + eslint-plugin-sonarjs (karmaşıklık, kod kokusu), jscpd (tekrar), `npm audit` (bağımlılık açığı), TypeScript `tsc --noEmit` |
| **Ölçüm betiği** | `03_Application/scripts/static-metrics.mjs`, kurallar `eslint.metrics.config.mjs` |
| **Ham sonuçlar** | `04_Static_Verification/metrics/once.json`, `sonra.json`, `v1.1.json` |

## 1. Yöntem

Uygulamanın ilk tam hali ölçüldü (`once`), bulgular düzeltildi, aynı betik ve aynı kurallarla yeniden ölçüldü (`sonra`). Dışlanan dosyalar üçüncü taraf veya üretilmiş koddur; ekip tarafından bakımı yapılmaz. Düzeltmelerden sonra unit ve integration testleri yeniden çalıştırıldı ve tümü geçti (394 test).

## 2. Önce / sonra

<!-- @table static once sonra v1.1 -->

"Düzeltme sonrası" ölçümü v1.0'ın uygulama koduna karşılık gelir. v1.1 sütunu `main` üzerinde (`aeb0411`) ölçüldü; hata düzeltmelerini, CR-01'i ve CR-02'yi içerir. Yeni kod kokusu, 10 eşiğini aşan fonksiyon veya bağımlılık açığı oluşmadı.

## 3. Bulgular ve düzeltmeler

### Kod kokuları (düzeltme öncesi)

<!-- @table smells once -->

- **Salt okunur olmayan bileşen özellikleri (56):** React bileşen parametreleri `Readonly<…>` yapıldı.
- **İç içe koşul ve atama (4):** erken dönüş ve ayrı değişkenlerle sadeleştirildi.
- **Kullanımdan kalkmış API (2):** güncel karşılıklarıyla değiştirildi.
- **Şifresiz protokol uyarısı (1):** adres ayrıştırmada kullanılan `http://placeholder.local` yer tutucusuydu (ağ isteği yok); kod yeniden düzenlenerek kaldırıldı.

### En karmaşık fonksiyonlar (düzeltme öncesi)

<!-- @table complex once -->

Form ve sayfa bileşenleri küçük alt bileşenlere ve yardımcı fonksiyonlara bölündü; 10 eşiğini aşan fonksiyon kalmadı.

### Bağımlılık açığı

Prisma üzerinden gelen `effect` paketinde üç yüksek önemde ReDoS bildirimi (GHSA-7589-6fvf-x4pw) vardı. `package.json` içindeki `overrides` ile düzeltilmiş sürüme yükseltildi.

## 4. Kalan bulgular

| Bulgu | Gerekçe |
|---|---|
| `sonarjs/function-return-type`, `src/auth.config.ts:37` | Auth.js `authorized` geri çağrısı hem `boolean` hem `Response` döndürmeyi bekler; imza kütüphanenin sözleşmesidir. |
| 2 küçük kod tekrarı (17 satır) | İki form ve iki sayfanın başındaki içe aktarma satırları; soyutlamak okunurluğu azaltır. |

## 5. Değerlendirme

Statik araçlar, dinamik testte ve incelemede bulunan beş hatanın (BUG-01…05) hiçbirini göstermedi. Bu beklenen bir sonuçtur: hepsi çalışma zamanındaki zamanlama, iş kuralı ve arayüz durumu hatalarıdır. Temiz statik ölçüm bu nedenle doğruluk kanıtı olarak yorumlanmamalıdır.

Lint ve tip denetimi her push'ta CI'da çalışır (`.github/workflows/ci.yml`).
