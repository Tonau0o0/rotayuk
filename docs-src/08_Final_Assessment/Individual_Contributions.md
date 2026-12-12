# Bireysel Katkılar – RotaYük

Bu belge, ekibin verdiği bilgilerle GitHub kayıtlarından derlenmiştir. Teslimden önce her üye kendi bölümünü okuyup onaylamalıdır.

| Üye | Öğrenci no | GitHub | Roller |
|---|---|---|---|
| Tunahan Karabulut | 2212721024 | [Tonau0o0](https://github.com/Tonau0o0) | Geliştirici, QA, test otomasyonu, hata ve değişiklik yönetimi |
| Eray Selçuk ERNA | 2212729006 | [Foq-XIII](https://github.com/Foq-XIII) | Kod inceleyen, test katkısı; diğer grubun projesinde işveren ekibi rolü |

## Tunahan Karabulut

| Çalışma | Kanıt |
|---|---|
| Planlama: STP, risk analizi, test tasarımları, izlenebilirlik matrisi | `02_Test_Planning/`, `a6df033` |
| Geliştirme: FR-01…FR-12 ve BR-01…BR-06 | [PR #1](https://github.com/Tonau0o0/rotayuk/pull/1), [PR #6](https://github.com/Tonau0o0/rotayuk/pull/6) |
| Birim, entegrasyon, sistem, performans ve kalıcılık testleri | `03_Application/tests/`, `05_Dynamic_Testing/` |
| Statik analiz ve CI | `04_Static_Verification/Static_Analysis_Report.pdf`, `029e168`, [GitHub Actions](https://github.com/Tonau0o0/rotayuk/actions) |
| Hata yönetimi: BUG-01…BUG-05 | Issue [#2](https://github.com/Tonau0o0/rotayuk/issues/2), [#3](https://github.com/Tonau0o0/rotayuk/issues/3), [#4](https://github.com/Tonau0o0/rotayuk/issues/4), [#7](https://github.com/Tonau0o0/rotayuk/issues/7), [#9](https://github.com/Tonau0o0/rotayuk/issues/9) |
| Değişiklik yönetimi: CR-01, CR-02 | Issue [#5](https://github.com/Tonau0o0/rotayuk/issues/5), [#10](https://github.com/Tonau0o0/rotayuk/issues/10); `07_Defect_Management/` |
| Elle test: BUG-04'ü buldu | Issue [#7](https://github.com/Tonau0o0/rotayuk/issues/7) |
| PR #8 incelemesi: 2 yorum ve onay | [r4899692757](https://github.com/Tonau0o0/rotayuk/pull/8#discussion_r4899692757), [r4899693327](https://github.com/Tonau0o0/rotayuk/pull/8#discussion_r4899693327) |
| İnceleme yorumlarına yanıtlar ve düzeltmeler | [PR #1](https://github.com/Tonau0o0/rotayuk/pull/1), [PR #6](https://github.com/Tonau0o0/rotayuk/pull/6); `Code_Review_Report.pdf` |
| İşverenle iletişim: UAT, varsayım kararları, CR-01 onayı | `06_Validation/`, `CR-01_Isveren_Onayli.pdf` |
| Birleştirmeler ve sürüm etiketleri | PR #1 (`4cbc284`), PR #6 (`479e9c7`), PR #8 (`bd0da6b`); etiket `v1.0` |

## Eray Selçuk ERNA

| Çalışma | Kanıt |
|---|---|
| İşveren ekibi rolü (diğer grubun projesi) | Bu depoda kaydı yoktur; ekip beyanı |
| PR #1 kod incelemesi: 6 bulgu ve onay | [PR #1](https://github.com/Tonau0o0/rotayuk/pull/1): [r4899447488](https://github.com/Tonau0o0/rotayuk/pull/1#discussion_r4899447488), [r4899451768](https://github.com/Tonau0o0/rotayuk/pull/1#discussion_r4899451768), [r4899461105](https://github.com/Tonau0o0/rotayuk/pull/1#discussion_r4899461105), [r4899464073](https://github.com/Tonau0o0/rotayuk/pull/1#discussion_r4899464073), [r4899466990](https://github.com/Tonau0o0/rotayuk/pull/1#discussion_r4899466990), [r4899472512](https://github.com/Tonau0o0/rotayuk/pull/1#discussion_r4899472512) |
| PR #6 kod incelemesi: 3 bulgu (radar hata yönetimi dahil) ve onay | [PR #6](https://github.com/Tonau0o0/rotayuk/pull/6): [r4899497629](https://github.com/Tonau0o0/rotayuk/pull/6#discussion_r4899497629), [r4899500462](https://github.com/Tonau0o0/rotayuk/pull/6#discussion_r4899500462), [r4900271514](https://github.com/Tonau0o0/rotayuk/pull/6#discussion_r4900271514) |
| BR-04 iptal sınırı için milisaniye hassasiyetinde birim testi | [PR #8](https://github.com/Tonau0o0/rotayuk/pull/8): `6df400f`, `e23218e` |

İncelemedeki 9 bulgunun 7'si düzeltildi, 1'i kod değişmeden açıklandı, 1'i v1.2'ye ertelendi.

## Süre ve araçlar

- Çalışma süreleri kaydedilmedi; bu yüzden tahmin yazılmadı.
- Kod, test ve belgelerin üretiminde **Claude Code**, Eray Selçuk ERNA'nın incelemesinde **Codex** kullanıldı (`AI_Usage_Declaration.pdf`).
- Commit'lerin çoğu Tunahan Karabulut'un git kimliğiyle atılmıştır ve Claude Code katkısı içerir. Commit sayısı tek başına katkı ölçüsü değildir.
