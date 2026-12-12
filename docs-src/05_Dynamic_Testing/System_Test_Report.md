# Sistem Test Raporu – RotaYük

| | |
|---|---|
| **Sürüm** | v1.0 (Bölüm 1–5) ve v1.1 (Bölüm 6) |
| **Ortam** | Windows 11, Node 24.15, üretim derlemesi (`next build` + `next start`), gömülü PostgreSQL, Chrome |
| **Araçlar** | Playwright 1.66 (fonksiyonel, güvenlik, gizlilik), k6 2.4.0 (performans), `scripts/persistence-run.mjs` (kalıcılık) |
| **Ham sonuçlar** | `05_Dynamic_Testing/results/v1.0/`, `results/v1.1/` |
| **Ekran görüntüleri** | `05_Dynamic_Testing/evidence/` (koşu sırasında otomatik alınır) |

## 1. Fonksiyonel sistem testleri

<!-- @table results TC-S- v1.0 -->

## 2. Fonksiyonel olmayan testler

<!-- @table results TC-N- v1.0 -->

### Performans koşulları (NFR-01, NFR-02)

- **TC-N-01:** 20 sanal kullanıcı, 5 dakika, 1.000 ilan (500 yük + 500 boş araç). İsteklerin yarısı HTML sayfasına, yarısı API'ye; 0–3 rastgele filtre.
- **TC-N-02:** 10 sanal kullanıcı, 2 dakika, 500 sentetik konaklama noktası, ≤ 1.500 km güzergâhlar. A-10 gereği yük testi **yedek rota sağlayıcısıyla** yapıldı; kamuya açık OSRM sunucusuna yalnız aralıklı tekil istek gönderildi.
- k6 ile uygulama **aynı bilgisayarda** çalıştı; ağ gecikmesi sonuçlara dahil değildir. Değerler gerçek bir sunucu ortamının tahmini olarak yorumlanmamalıdır (R-09).

### Güvenlik (NFR-03)

Denenenler: tokensız ve değiştirilmiş token ile tüm uç noktalar, yetkisiz roller, başkasının kaynak ID'si (IDOR), filtrelerde SQL enjeksiyonu, yorum ve ilan metninde XSS. Bunların hepsi engellendi. **v1.0'da kalan sorun BUG-01'dir:** çıkış, sayfa hâlâ yüklenirken yapılırsa oturum geri geliyordu. Ortak kullanılan bir bilgisayarda sonraki kişi hesaba erişebilirdi.

## 3. Başarısız testler (v1.0)

TC-S-04 (BUG-03) ve TC-N-03 (BUG-01). Entegrasyon seviyesindeki TC-I-15 (BUG-02) ile birlikte ayrıntılar `Bug_Report.xlsx` içindedir. Üçü de v1.1'de düzeltildi (Bölüm 6).

## 4. Koşu geçmişi ve kararsız sonuçlar

| Koşu | Sonuç | Açıklama |
|---|---|---|
| 1 (normal derleme) | 20/21 | TC-S-08 yürütülemedi: Playwright'ın Node çalışan süreci testin başında çöktü (0xC0000409). Uygulama hatası değil; tek başına 3/3 geçti |
| 2 (kapsam derlemesi) | 20/21 | Kayıt/çıkış testi kaldı. İncelemede gerçek bir hata olduğu görüldü: **BUG-01**. Zamanlamaya bağlı olduğu için 1. koşuda görünmemişti |
| Sonuç koşusu | Yukarıdaki tablolar | Üç hata için ayrı otomatik testler eklendikten sonra |

BUG-01, "kararsız test" olarak geçiştirilmek yerine araştırıldığı için bulundu. Yarışı bilinçli kuran betikle 20 denemenin 19'unda yeniden üretildi.

## 5. Yürütülmeyen testler

**TC-N-05 (kullanılabilirlik, NFR-06):** 5 katılımcıdan 1'i tamamlandı (K1: 18, 23, 11 sn; 0 hata). Ölçüt en az 4/5 katılımcı istediği için sonuç verilemez; `Blocked` olarak kayıtlıdır. Form: `06_Validation/Usability_Form_Isveren.pdf`. v1.1 için oturum yapılmadı (`Not Run`).

## 6. v1.1 sonuçları

Bütün testler `main` üzerinde, `aeb0411` commit'inde tek turda yürütüldü: Playwright 26/26 geçti, k6, kalıcılık ve tekil OSRM ölçümleri aynı turda yapıldı. CR-01 için TC-S-11, CR-02 için TC-S-12 eklendi; TC-S-07 BUG-05 için genişletildi. Testler, çalışan uygulamadan ayrı bir PostgreSQL kümesinde koştu.

<!-- @table results TC-S- v1.1 -->

<!-- @table results TC-N- v1.1 -->

**v1.0 ile performans karşılaştırması:** arama p95 45 → 47 ms ile hemen hemen aynı. Rota p95 118 → 173 ms'ye çıktı; nedeni araştırılmadı. Değer 3.000 ms sınırının çok altındadır. Koşu sırasında işlemci yükü ölçülemedi (yük sayacı değer döndürmedi), bu yüzden fark ne koda ne de ortama bağlanabilir.

**BUG-04 (Low / P3), çözüldü:** puan formu puanlamadan sonra ve Yolda iken de görünüyordu; `0e5e4e3` ile düzeltildi, TC-S-09 artık denetliyor.

**BUG-05 (Medium / P2), çözüldü:** işveren UAT'ında bulundu; `6cb5f4a` ile düzeltildi. TC-S-07 aynı adımları ve 2 km uyarısını arayüzden doğruluyor.
