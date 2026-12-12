# Yapay Zekâ Kullanım Beyanı – RotaYük

## 1. Kullanılan araçlar

| Araç | Ne için kullanıldı | Çıktı |
|---|---|---|
| Claude (sohbet) | Gereksinimlerin analizi, çalışma planı, kök `CLAUDE.md` yönergesi | `CLAUDE.md` |
| Claude Code | Uygulama kodu, testler, veri üreteçleri, CI, ölçüm betikleri, test koşularının yürütülmesi, belge taslakları, Issue kayıtları | `02_…`–`08_…` dizinleri |

Claude Code'un katkısı büyüktür: kodun, testlerin ve belgelerin çoğunu üretmiştir. Yapay zekâ katkılı commit'ler `Co-Authored-By: Claude` satırı taşır.

## 2. Prototip beyanı

Uygulama sıfırdan başlamamıştır. İsterler gelmeden önce geliştirilmiş **"BoşKapasite"** prototipi `e81b405` commit'iyle başlangıç iskeleti olarak eklenmiştir; test planı bundan önce (`a6df033`) gönderilmiştir. Kimlik doğrulama iskeleti, arayüz bileşenleri ve yerel veritabanı betiği prototipten gelir. SRS dışı modüller kaldırılmış; iş kuralları, durum makinesi, rota, radar, konum modülleri ve testler SRS'e göre yazılmıştır.

## 3. Çıktılar nasıl doğrulandı

- **Sonuçlar araç çıktısıdır.** `Execution_Log` elle yazılmaz; `tools/docs/record-executions.mjs` Vitest, Playwright ve k6 çıktılarından üretir. Ham dosyalar depodadır.
- **Testin gerçekten hata yakaladığı** kontrollü bir değişiklikle gösterildi: BR-04 sınırı bilerek bozulduğunda CI kırıldı (`ci-fail-demo` dalı).
- **Başarısızlıklar gizlenmedi:** v1.0'da üç hata bulundu, Issue açıldı ve v1.0 sonuçları `Fail` olarak korundu; düzeltmeler v1.1'dedir.
- Yürütülmeyen testler `Not Run` olarak bırakıldı.

## 4. Sınırlar

- Kod ve testleri aynı araç yazmıştır; aynı yanlış anlama ikisine de yansımış olabilir. Bu riski insan kod incelemesi ve karşı grubun UAT'ı azaltır.
- Kod incelemesini ekip arkadaşı GitHub'da yapmıştır. İnceleme yorumlarına verilen yanıtlar, düzeltmeler ve `Code_Review_Report` metni kullanıcının talimatıyla Claude Code tarafından hazırlanmıştır; raporun kontrol listesi, inceleme süresi ve onayı insanlara bırakılmıştır.
- UAT'ı ve kullanılabilirlik ölçümünü işveren ekibi yürüttü; asıl raporları `06_Validation/*_Isveren.pdf` ve `Employer_Feedback.pdf` dosyalarıdır. Sonuçların özeti, geliştirici yanıtları, BUG-05 ve CR-02 Claude Code ile hazırlandı. Bireysel katkı beyanı **yapay zekâ tarafından doldurulmamıştır**.
- Konaklama ve radar noktaları sentetiktir; gerçek yer veya kişi bilgisi içermez.

## 5. Ekip onayı

> Aşağıdaki alanı ekip üyeleri, belgeleri ve kodu kendileri gözden geçirdikten sonra doldurur.

| Üye | Gözden geçirdiği bölümler | Tarih | İmza |
|---|---|---|---|
| Tunahan Karabulut | | | |
| [EKİP ÜYESİ 2 – ad, no] | | | |
