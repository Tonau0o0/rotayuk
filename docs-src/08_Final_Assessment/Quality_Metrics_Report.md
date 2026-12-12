# Kalite Metrikleri Raporu – RotaYük

Tüm sayılar depodaki ölçüm dosyalarından üretilir. Paydası 0 olan oranlar `N/A` yazılır. `Blocked` ve `Not Run` testler geçme oranına katılmaz ve ayrı sayılır.

## 1. Test yürütme – v1.0

<!-- @table execution v1.0 -->

Pass oranı = Pass / (Pass + Fail). Kaynak: `tools/docs/data/executions.json`.

## 2. Hata metrikleri – v1.0

<!-- @table density v1.0 sonra -->

<!-- @table bugs -->

## 3. Kod kapsamı – v1.0 (Istanbul)

<!-- @table codecov v1.0 -->

## 4. Statik metrikler

<!-- @table static once sonra -->

## 5. Gereksinim kapsamı ve sonuçları – v1.0

Her gereksinimin en az bir testi vardır (24/24, %100). Aşağıdaki sonuçlar yürütmeye göredir; bir gereksinimin tek testi bile kalırsa sonucu `Fail` olur.

<!-- @table reqs v1.0 -->

## 6. Yorum

- Üç hatanın ikisi yüksek önemdedir ve ikisi de planlı testlerin dışında, beklenmedik bir sonucun araştırılması ve keşif testiyle bulunmuştur. Yalnız planlı testlere bakılsaydı v1.0 olduğundan iyi görünecekti.
- Hata sayısı **bulunan** hatalardır. Bağımsız inceleme ve UAT henüz yapılmadığından gerçek sayı daha yüksek olabilir.
- Performans değerleri tek bilgisayarda ölçülmüştür ve yalnız NFR eşiklerinin bu ortamda karşılandığını gösterir.
