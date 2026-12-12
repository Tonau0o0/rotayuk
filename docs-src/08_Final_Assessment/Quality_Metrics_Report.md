# Kalite Metrikleri Raporu – RotaYük

Tüm sayılar depodaki ölçüm dosyalarından üretilir. Paydası 0 olan oranlar `N/A` yazılır. `Blocked` ve `Not Run` testler geçme oranına katılmaz ve ayrı sayılır.

## 1. Test yürütme

### v1.0

<!-- @table execution v1.0 -->

### v1.1

<!-- @table execution v1.1 -->

Pass oranı = Pass / (Pass + Fail). Kaynak: `tools/docs/data/executions.json`.

## 2. Hata metrikleri

### v1.0

<!-- @table density v1.0 sonra -->

### v1.1

<!-- @table density v1.1 v1.1 -->

<!-- @table bugs -->

## 3. Kod kapsamı (Istanbul)

### v1.0

<!-- @table codecov v1.0 -->

### v1.1

<!-- @table codecov v1.1 -->

## 4. Statik metrikler

<!-- @table static once sonra v1.1 -->

## 5. Gereksinim kapsamı ve sonuçları – v1.1

Her gereksinimin en az bir testi vardır (24/24, %100). Aşağıdaki sonuçlar yürütmeye göredir; bir gereksinimin tek testi bile kalırsa sonucu `Fail` olur.

<!-- @table reqs v1.1 -->

v1.0'da `Fail` olan gereksinimler: FR-01, FR-02, FR-05, FR-07, FR-08, NFR-03, BR-02 (UAT sonuçları dahil).

## 6. Yorum

- v1.0'da ekibin bulduğu üç hatanın ikisi yüksek önemdeydi ve planlı testlerin dışında, beklenmedik bir sonucun araştırılması ve keşif testiyle bulundu. BUG-05'i ise işveren UAT'ta buldu: otomatik testler topluluk katmanını yalnız harici servis çökmüşken denetliyordu.
- v1.0 hata yoğunluğu v1.0'da bulunan 4 hatayı (UAT'taki BUG-05 dahil), v1.1 değeri bunlara BUG-04'ü ekleyerek hesaplanır. İki değer bu yüzden doğrudan kalite karşılaştırması değildir.
- **Açık hatalar (v1.1):** bilinen açık hata yok. v1.1'in test, kapsam, performans ve statik değerlerinin tümü `aeb0411` commit'inde tek turda ölçüldü. BUG-01…03 kapatıldı; BUG-04 ve BUG-05 düzeltilip ekipçe doğrulandı, Issue'ları açık.
- Hata sayısı **bulunan** hatalardır. İşveren v1.1'i henüz test etmediğinden gerçek sayı daha yüksek olabilir.
- Performans değerleri tek bilgisayarda ölçülmüştür ve yalnız NFR eşiklerinin bu ortamda karşılandığını gösterir. v1.1'de rota p95 değeri 118 ms'den 173 ms'ye çıktı; nedeni araştırılmadı.
