# Entegrasyon Test Raporu – RotaYük

| | |
|---|---|
| **Sürüm** | v1.0 (Bölüm 1–4) ve v1.1 (Bölüm 5) |
| **Nesne** | API işleyicileri + servisler + gerçek PostgreSQL |
| **Araç** | Vitest 5, `npm run test:integration`; veritabanı `rotayuk_test` |
| **Ham sonuç** | `05_Dynamic_Testing/results/v1.0/vitest.json` |
| **Testler** | `03_Application/tests/integration/` |

## 1. Yaklaşım

İstekler gerçek API işleyicilerine gönderilir; veritabanı taklit edilmez. Bu sayede satır kilidi, benzersizlik kısıtı ve işlem bütünlüğü gerçekten sınanır. Yalnız iki şey taklit edilir: oturumdaki kullanıcı kimliği ve dış servisler (OSRM, radar). Oturum çerezinin kendisi sistem testlerinde sınanır.

**Hata enjeksiyonu:** radar ve rota servislerinde 6 sn gecikme, HTTP 503 ve bağlantı hatası üretildi.
**Eşzamanlılık:** çift kabul, eşzamanlı yanlış teslim kodu ve mükerrer puan yarışları tekrarlı olarak denendi.

## 2. Sonuçlar

<!-- @table results TC-I- v1.0 -->

## 3. Başarısız test

**TC-I-15 (BUG-02):** taşıyıcı, eşleşmiş sevkiyattaki aracını uyumsuz hale getirebiliyor. Kod incelemesi ve keşif denemesiyle bulundu, ardından otomatik teste dönüştürüldü. v1.0 kodunda `it.fails` ile işaretlidir: CI kırılmaz, ancak raporlarda **Fail** sayılır. Hata düzelince işaretli test kırılır; işaret v1.1'de bu şekilde kaldırıldı.

## 4. Kapsam (statement / branch)

<!-- @table codecov v1.0 -->

- **Araç:** Istanbul; unit, integration ve system koşularında aynı enstrümantasyon kullanılır, sonuçlar birleştirilir (`npm run coverage:full`).
- **Kapsam dışı:** üretilen Prisma istemcisi, `components/ui` (shadcn, üçüncü taraf), tip dosyaları.
- Unit ve integration testleri arayüzü çalıştırmaz; bu yüzden tek başlarına tüm `src` üzerinde hedefin altındadır. Hedefler (statement ≥ %80, branch ≥ %70) sistem testleriyle **birleşik** ölçümde karşılanır. İki değer de açıkça verilmiştir.
- HTML raporlar: `05_Dynamic_Testing/Coverage_Report/`.

## 5. v1.1 sonuçları

BUG-02 düzeltildi; CR-01 için TC-I-16, CR-02 için TC-I-17 eklendi; TC-I-07, I-08, I-09 ve I-15 genişletildi. Sonuçlar ve kapsam `aeb0411` koşusuna aittir: unit + integration 432/432 geçti.

<!-- @table results TC-I- v1.1 -->

### Kapsam – v1.1

<!-- @table codecov v1.1 -->

## 6. Koşu notları

- **12.12.2026 16:18 (yerel Windows koşusu):** tam koşuda `providers.test.ts` dosyasını çalıştıran süreç 0xC0000409 koduyla çöktü; 77 testin 71'i tamamlandı. Dosya 16:20'de tek başına çalıştırıldığında 18/18 geçti. Çökmenin nedeni belirlenemedi. Not ekip kaydına dayanır; ham çıktı depoda yoktur.
- Aynı hata kodu Playwright sürecinde de görülmüştür (Sistem Test Raporu Bölüm 4, Regresyon Raporu Bölüm 8). Tekrar edebilir; bu durumda koşu tamamlanmış sayılmamalı ve yeniden başlatılmalıdır.
- v1.1'in son ölçümünde (`aeb0411`) tam koşu ve kapsam koşusu çökme olmadan 432/432 geçti.
