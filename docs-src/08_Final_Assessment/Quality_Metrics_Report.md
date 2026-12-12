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

v1.0'da `Fail` olan gereksinimler: FR-01, FR-02, FR-05, NFR-03, BR-02.

## 6. Yorum

- Üç hatanın ikisi yüksek önemdedir ve ikisi de planlı testlerin dışında, beklenmedik bir sonucun araştırılması ve keşif testiyle bulunmuştur. Yalnız planlı testlere bakılsaydı v1.0 olduğundan iyi görünecekti.
- Hata yoğunluğu sürümler arasında aynı hata kümesini (v1.0'da bulunan 3 hata) gösterir; v1.1'de yeni hata bulunmadı.
- Hata sayısı **bulunan** hatalardır. Bağımsız inceleme ve UAT henüz yapılmadığından gerçek sayı daha yüksek olabilir.
- Performans değerleri tek bilgisayarda ölçülmüştür ve yalnız NFR eşiklerinin bu ortamda karşılandığını gösterir.
