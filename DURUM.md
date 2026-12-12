# DURUM – RotaYük

_Son güncelleme: F2 sonu (12.12.2026). Kesinti olursa buradan devam edilir._

## Fazlar

| Faz | Durum | Kanıt |
|---|---|---|
| F0 – Gereksinimler ve dizin yapısı | Tamam | `43c4001` |
| F1 – Test planı, risk, test tasarımı, RTM | Tamam | `a6df033` |
| F2 – Prototip iskeleti | Tamam | Prototip testleri: 189 unit, 16 integration geçti; derleme başarılı |
| F3 – Uygulama + unit testler (PR-1) | Sırada | – |
| F4 – Integration, kapsam, CI, statik analiz | Bekliyor | – |
| F5 – System, performans, güvenlik | Bekliyor | – |
| F6 – v1.0 raporları + README | Bekliyor | – |
| F7 – CR-01, retest, regresyon, v1.1 (PR-2) | Bekliyor | – |

## Alınan kararlar

- **A-11 eklendi:** aynı aracın çakışan tarihlerde birden çok sevkiyata atanması SRS'te kısıtlanmamış; v1.0'da engellenmez, kalan risk olarak raporlanır.
- Doküman üretimi: `tools/docs/` (kaynak veri `data/`, metinler `docs-src/`). PDF, sistemdeki Edge ile üretilir; Chromium indirilmez.

## Başarısız / Blocked testler

Henüz test yürütülmedi.

## İnsan yapacak

- [ ] Ekip Üyesi 2'nin adı, numarası ve GitHub hesabı: `[EKİP ÜYESİ 2 – ad, no, GitHub]` yer tutucularını doldur (`docs-src/`, `tools/docs/data/risks.mjs`, sonra `npm run pdf` ve `npm run xlsx`)
- [ ] Takım arkadaşını collaborator olarak ekle
- [ ] STP Bölüm 5'teki açıklama sorularını (A-01…A-11) işverene gönder
