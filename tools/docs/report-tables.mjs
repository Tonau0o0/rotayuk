/** Rapor PDF'lerindeki sayısal tablolar: yalnız depodaki ölçüm/yürütme dosyalarından hesaplanır. */
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { bugs } from './data/bugs.mjs';
import { requirements } from './data/requirements.mjs';
import { testCases } from './data/testcases.mjs';

export function reportTables({ root, md, executions }) {
  const json = (file) => { const f = path.join(root, file); return existsSync(f) ? JSON.parse(readFileSync(f, 'utf8')) : null; };
  const metrics = (label) => json(`04_Static_Verification/metrics/${label}.json`);
  const coverage = (version) => json(`05_Dynamic_Testing/Coverage_Report/summary-${version}.json`);
  const num = (n, d = 2) => Number(n).toLocaleString('tr-TR', { maximumFractionDigits: d });
  const pct = (a, b) => (b ? `%${num((a / b) * 100, 1)}` : 'N/A');
  const of = (version, prefix = 'TC-') => testCases.filter((t) => t.id.startsWith(prefix) && (!t.since || t.since <= version)).map((t) => ({ ...t, run: executions.find((e) => e.id === t.id && e.version === version) }));
  const tally = (rows, status) => rows.filter((r) => (r.run?.status ?? 'Not Run') === status).length;
  const LEVELS = [['Unit', 'TC-U-'], ['Integration', 'TC-I-'], ['System (fonksiyonel)', 'TC-S-'], ['System (fonksiyonel olmayan)', 'TC-N-'], ['UAT', 'TC-UAT-']];
  const LABELS = { once: 'Düzeltme öncesi', sonra: 'Düzeltme sonrası', 'v1.1': 'v1.1' };

  return {
    /** Statik ölçümler yan yana: static once sonra */
    static: (...labels) => {
      const found = labels.filter(Boolean).map((l) => [l, metrics(l)]).filter(([, m]) => m);
      const row = (name, get) => [name, ...found.map(([, m]) => get(m))];
      return md(['Ölçüt', ...found.map(([l, m]) => `${LABELS[l] ?? l} (${m.commit})`)], [
        row('Kaynak dosya', (m) => m.loc.files),
        row('Kod satırı (LOC, boş ve yorum hariç)', (m) => num(m.loc.code, 0)),
        row('Fonksiyon sayısı', (m) => m.cyclomatic.functions),
        row('Ortalama döngüsel karmaşıklık', (m) => num(m.cyclomatic.average)),
        row('En yüksek döngüsel karmaşıklık', (m) => m.cyclomatic.max),
        row('Karmaşıklığı > 10 olan fonksiyon', (m) => m.cyclomatic.above10),
        row('Kod kokusu (SonarJS)', (m) => m.smells.total),
        row('Kod kokusu / 1.000 satır', (m) => num((m.smells.total / m.loc.code) * 1000)),
        row('Kod tekrarı (jscpd)', (m) => `%${num(m.duplication.percentage)} (${m.duplication.clones} kopya)`),
        row('Bağımlılık açığı (npm audit, high + critical)', (m) => m.audit.all.high + m.audit.all.critical),
      ]);
    },
    smells: (label) => md(['Kural', 'Adet'], Object.entries(metrics(label).smells.byRule).sort((a, b) => b[1] - a[1])),
    complex: (label) => md(['Fonksiyon', 'Konum', 'Karmaşıklık'], metrics(label).cyclomatic.top.slice(0, 6).map((t) => [t.name, t.location, t.value])),
    /** codecov v1.0 → katman × test takımı */
    codecov: (version) => {
      const { suites } = coverage(version);
      const names = { 'unit-integration': 'Unit + integration', system: 'System', birlesik: 'Birleşik' };
      const keys = Object.keys(suites);
      return md(['Katman', ...keys.flatMap((k) => [`${names[k] ?? k} statement`, `${names[k] ?? k} branch`])],
        Object.keys(suites[keys[0]]).map((layer) => [layer, ...keys.flatMap((k) => [suites[k][layer].statements, suites[k][layer].branches].map((c) => `%${num(c.pct)} (${c.covered}/${c.total})`))]));
    },
    /** execution v1.0 → seviye × durum */
    execution: (version) => {
      const row = (name, rows) => { const p = tally(rows, 'Pass'), f = tally(rows, 'Fail'); return [name, rows.length, p, f, tally(rows, 'Blocked'), tally(rows, 'Not Run'), pct(p, p + f)]; };
      return md(['Seviye', 'Tasarlanan', 'Pass', 'Fail', 'Blocked', 'Not Run', 'Pass oranı (Pass / yürütülen)'],
        [...LEVELS.map(([name, prefix]) => row(name, of(version, prefix))), row('Toplam', of(version))]);
    },
    /** Yalnız o sürümde yürütülenler: rerun v1.1 */
    rerun: (version, ids) => md(['Test ID', 'Gereksinim', 'v1.0', version, 'Gerçek sonuç', 'Commit', 'Tarih'], of(version).filter((t) => t.run && (!ids || ids.split(',').includes(t.id.replace('TC-', ''))))
      .map((t) => [t.id, t.req.join(', '), executions.find((e) => e.id === t.id && e.version === 'v1.0')?.status ?? (t.since ? 'yoktu' : 'Not Run'), t.run.status, t.run.actual, t.run.commit, t.run.date])),
    bugs: () => md(['Bug', 'Başlık', 'Gereksinim', 'Test', 'Severity / Priority', 'Durum', 'Retest', 'Issue'], bugs.map((b) => [b.id, b.title, b.req, b.test, `${b.severity} / ${b.priority}`, b.status, b.retest, b.issue.split('/').at(-1)])),
    /** Gereksinim sonucu: bağlı testlerin en son yürütmesine göre */
    reqs: (version) => md(['Gereksinim', 'Açıklama', 'Pass', 'Fail', 'Not Run', 'Sonuç'], requirements.map((r) => {
      const rows = of(version).filter((t) => t.req.includes(r.id)).map((t) => ({ run: t.run ?? executions.find((e) => e.id === t.id && e.version === 'v1.0') }));
      const [p, f, n] = ['Pass', 'Fail', 'Not Run'].map((s) => tally(rows, s));
      return [r.id, r.desc, p, f, n, f ? 'Fail' : !p ? 'Not Run' : n ? 'Kısmi (kalan: insan testi)' : 'Pass'];
    })),
    density: (version, label) => {
      const loc = metrics(label).loc.code, known = bugs.filter((b) => version === 'v1.1' || b.found === 'v1.0');
      const open = version === 'v1.0' ? known : known.filter((b) => !['Resolved', 'Closed'].includes(b.status));
      return md(['Ölçüt', 'Değer'], [['Bulunan hata', known.length], ['Düzeltilmemiş hata', open.length], ['Düzeltilmemiş kritik / yüksek hata', `${open.filter((b) => b.severity === 'Critical').length} / ${open.filter((b) => b.severity === 'High').length}`],
        ['Kod satırı', num(loc, 0)], ['Hata yoğunluğu (hata / KLOC)', num(known.length / (loc / 1000))]]);
    },
  };
}
