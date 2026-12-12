// Risk_Analysis.xlsx, Test_Cases.xlsx ve Traceability_Matrix.xlsx üretir.
// Formüller Excel formülü olarak yazılır; önizleyiciler için hesaplanmış değer de saklanır.
import ExcelJS from 'exceljs';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { requirements, assumptions } from './data/requirements.mjs';
import { risks } from './data/risks.mjs';
import { testCases } from './data/testcases.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const planDir = path.join(root, '02_Test_Planning');
const execFile = path.join(root, 'tools/docs/data/executions.json');
const recorded = existsSync(execFile) ? JSON.parse(readFileSync(execFile, 'utf8')) : [];
const STATUSES = ['Pass', 'Fail', 'Blocked', 'Not Run'];
const STATUS_COLOR = { Pass: 'FFC6EFCE', Fail: 'FFFFC7CE', Blocked: 'FFFFEB9C', 'Not Run': 'FFE7E6E6' };

/** v1.0 planı: kaydı olmayan her test "Not Run" satırıyla görünür. */
const executions = [
  ...testCases
    .filter((t) => !t.since && !recorded.some((e) => e.id === t.id && e.version === 'v1.0'))
    .map((t) => ({ id: t.id, version: 'v1.0', status: 'Not Run' })),
  ...recorded,
].sort((a, b) => a.version.localeCompare(b.version)
  || testCases.findIndex((t) => t.id === a.id) - testCases.findIndex((t) => t.id === b.id));
const versions = [...new Set(executions.map((e) => e.version))];

const border = { style: 'thin', color: { argb: 'FFBFBFBF' } };
const borders = { top: border, left: border, bottom: border, right: border };
const fill = (argb) => ({ type: 'pattern', pattern: 'solid', fgColor: { argb } });

function newBook() {
  const wb = new ExcelJS.Workbook();
  wb.creator = 'RotaYük Geliştirici + QA Ekibi';
  return wb;
}

/** Başlığı dondurulmuş, filtreli standart tablo. columns: [başlık, genişlik] */
function table(wb, name, columns, rows) {
  const ws = wb.addWorksheet(name, {
    views: [{ state: 'frozen', ySplit: 1 }],
    pageSetup: { orientation: 'landscape', fitToPage: true, fitToWidth: 1, fitToHeight: 0, paperSize: 9 },
  });
  ws.columns = columns.map(([header, width]) => ({ header, width }));
  ws.getRow(1).eachCell((c) => {
    c.font = { bold: true, color: { argb: 'FFFFFFFF' } };
    c.fill = fill('FF1F4E78');
    c.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
    c.border = borders;
  });
  ws.getRow(1).height = 32;
  for (const r of rows) {
    ws.addRow(r).eachCell({ includeEmpty: true }, (c) => {
      c.alignment = { vertical: 'top', wrapText: true };
      c.border = borders;
    });
  }
  ws.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: columns.length } };
  return ws;
}

function statusColumn(ws, letter, from, to, values = STATUSES) {
  for (let r = from; r <= to; r++) {
    ws.getCell(`${letter}${r}`).dataValidation = { type: 'list', allowBlank: true, formulae: [`"${values.join(',')}"`] };
  }
  ws.addConditionalFormatting({
    ref: `${letter}${from}:${letter}${to}`,
    rules: values.map((v, i) => ({
      type: 'cellIs', operator: 'equal', priority: i + 1, formulae: [`"${v}"`],
      style: { fill: { type: 'pattern', pattern: 'solid', bgColor: { argb: STATUS_COLOR[v] ?? 'FFFFFFFF' } } },
    })),
  });
}

const f = (formula, result) => ({ formula, result });

// ---------------------------------------------------------------- Risk
{
  const wb = newBook();
  const level = (s) => (s >= 15 ? 'Yüksek' : s >= 8 ? 'Orta' : 'Düşük');
  const ws = table(wb, 'Risk_Analysis', [
    ['Risk ID', 9], ['Risk tanımı', 42], ['Kategori', 12], ['İlgili gereksinim', 20], ['Olasılık (1–5)', 11],
    ['Etki (1–5)', 10], ['Skor (O×E)', 10], ['Seviye', 10], ['Azaltma stratejisi', 48], ['İlgili test / izleme', 30], ['Sorumlu', 20], ['Durum', 12],
  ], risks.map((r, i) => {
    const n = i + 2;
    return [r.id, r.risk, r.category, r.req, r.p, r.i, f(`E${n}*F${n}`, r.p * r.i),
      f(`IF(G${n}>=15,"Yüksek",IF(G${n}>=8,"Orta","Düşük"))`, level(r.p * r.i)), r.mitigation, r.tests, r.owner, r.status];
  }));
  const last = risks.length + 1;
  ws.addConditionalFormatting({ ref: `H2:H${last}`, rules: [['Yüksek', 'FFFFC7CE'], ['Orta', 'FFFFEB9C'], ['Düşük', 'FFC6EFCE']].map(([v, c], i) => ({
    type: 'cellIs', operator: 'equal', priority: i + 1, formulae: [`"${v}"`], style: { fill: { type: 'pattern', pattern: 'solid', bgColor: { argb: c } } } })) });
  for (let r = 2; r <= last; r++) {
    for (const c of ['E', 'F']) ws.getCell(`${c}${r}`).dataValidation = { type: 'whole', operator: 'between', formulae: [1, 5] };
    ws.getCell(`L${r}`).dataValidation = { type: 'list', formulae: ['"Açık,Azaltıldı,Gerçekleşti,Kapalı"'] };
  }
  const count = (l) => risks.filter((r) => level(r.p * r.i) === l).length;
  table(wb, 'Özet', [['Ölçüt', 34], ['Değer', 12], ['Açıklama', 60]], [
    ['Yüksek risk sayısı', f(`COUNTIF(Risk_Analysis!H2:H${last},"Yüksek")`, count('Yüksek')), 'Skor ≥ 15 – ilgili gereksinimler önce test edilir (P1)'],
    ['Orta risk sayısı', f(`COUNTIF(Risk_Analysis!H2:H${last},"Orta")`, count('Orta')), 'Skor 8–14'],
    ['Düşük risk sayısı', f(`COUNTIF(Risk_Analysis!H2:H${last},"Düşük")`, count('Düşük')), 'Skor < 8'],
    ['Toplam', f('SUM(B2:B4)', risks.length), ''],
    ['En yüksek skor', f(`MAX(Risk_Analysis!G2:G${last})`, Math.max(...risks.map((r) => r.p * r.i))), ''],
  ]);
  const m = wb.addWorksheet('Risk matrisi');
  m.columns = [{ width: 16 }, ...Array(5).fill({ width: 16 })];
  m.addRow(['Olasılık \\ Etki', 1, 2, 3, 4, 5]).font = { bold: true };
  for (let p = 5; p >= 1; p--) {
    const row = m.addRow([p, ...[1, 2, 3, 4, 5].map((i) => risks.filter((r) => r.p === p && r.i === i).map((r) => r.id).join(', '))]);
    row.height = 34;
    for (let i = 1; i <= 5; i++) {
      const s = p * i; const c = row.getCell(i + 1);
      c.fill = fill(s >= 15 ? 'FFFFC7CE' : s >= 8 ? 'FFFFEB9C' : 'FFC6EFCE');
      c.alignment = { wrapText: true, horizontal: 'center', vertical: 'middle' };
      c.border = borders;
    }
  }
  await wb.xlsx.writeFile(path.join(planDir, 'Risk_Analysis.xlsx'));
}

// ---------------------------------------------------------- Test cases
{
  const wb = newBook();
  table(wb, 'Test_Cases', [
    ['Test ID', 11], ['Req ID', 15], ['Story / AC', 18], ['Use Case', 12], ['Amaç', 30], ['Seviye', 14], ['Teknik', 18], ['Pozitif / Negatif', 12],
    ['Ön koşul', 26], ['Test verisi', 40], ['Adımlar', 40], ['Beklenen sonuç', 44], ['Otomasyon', 14], ['Öncelik', 9],
  ], testCases.map((t) => [t.id, t.req.join(', '), t.story, t.uc, t.purpose, t.level, t.technique, t.polarity, t.pre, t.data, t.steps, t.expected, t.auto, t.prio]));

  const log = table(wb, 'Execution_Log', [
    ['Test ID', 11], ['Sürüm', 8], ['Commit', 11], ['Tarih', 17], ['Gerçek sonuç', 60], ['Durum', 10], ['Kanıt', 44], ['Bug ID', 11], ['Yürüten', 24],
  ], executions.map((e) => [e.id, e.version, e.commit ?? '', e.date ?? '', e.actual ?? '', e.status, e.evidence ?? '', e.bug ?? '', e.by ?? '']));
  const last = executions.length + 1;
  statusColumn(log, 'F', 2, last);

  const n = (v, s, lvl) => executions.filter((e) => e.version === v && e.status === s && (!lvl || testCases.find((t) => t.id === e.id).level.startsWith(lvl))).length;
  const rate = (p, fl) => (p + fl ? p / (p + fl) : 'N/A');
  const sum = table(wb, 'Özet', [['Sürüm', 12], ['Pass', 9], ['Fail', 9], ['Blocked', 9], ['Not Run', 9], ['Toplam', 9], ['Yürütülen (Pass+Fail)', 14], ['Pass rate (Pass / yürütülen)', 18]],
    versions.map((v, i) => {
      const r = i + 2;
      const c = (s) => f(`COUNTIFS(Execution_Log!$B$2:$B$${last},$A${r},Execution_Log!$F$2:$F$${last},"${s}")`, n(v, s));
      const p = n(v, 'Pass'), fl = n(v, 'Fail');
      return [v, c('Pass'), c('Fail'), c('Blocked'), c('Not Run'), f(`SUM(B${r}:E${r})`, executions.filter((e) => e.version === v).length),
        f(`B${r}+C${r}`, p + fl), f(`IF(G${r}=0,"N/A",B${r}/G${r})`, rate(p, fl))];
    }));
  sum.getColumn(8).numFmt = '0.0%';
  sum.addRow([]);
  const head = sum.addRow(['Seviye', 'Tasarlanan test']);
  head.font = { bold: true };
  for (const [label, prefix] of [['Unit', 'TC-U-'], ['Integration', 'TC-I-'], ['System (fonksiyonel)', 'TC-S-'], ['System (fonk. olmayan)', 'TC-N-'], ['UAT', 'TC-UAT-']]) {
    sum.addRow([label, f(`COUNTIF(Test_Cases!$A$2:$A$${testCases.length + 1},"${prefix}*")`, testCases.filter((t) => t.id.startsWith(prefix)).length)]);
  }
  await wb.xlsx.writeFile(path.join(planDir, 'Test_Cases.xlsx'));
}

// ----------------------------------------------------------------- RTM
{
  const { bugs: known } = await import('./data/bugs.mjs'); // elle bulunan hatalar yürütme kaydında yer almaz
  const wb = newBook();
  const latest = (id) => executions.filter((e) => e.id === id).at(-1);
  const rows = requirements.map((r) => {
    const tests = testCases.filter((t) => t.req.includes(r.id));
    const runs = tests.map((t) => latest(t.id));
    const c = Object.fromEntries(STATUSES.map((s) => [s, runs.filter((x) => x.status === s).length]));
    const result = c.Fail ? 'Fail' : c.Pass === runs.length ? 'Pass' : c.Pass ? 'Kısmi' : c.Blocked ? 'Blocked' : 'Not Run';
    const uniq = (xs) => [...new Set(xs.filter(Boolean))];
    const bugs = uniq([...executions.filter((e) => tests.some((t) => t.id === e.id)).map((e) => e.bug), ...known.filter((x) => x.req.split(', ').includes(r.id)).map((x) => x.id)]).sort();
    const retests = executions.filter((e) => e.version !== 'v1.0' && tests.some((t) => t.id === e.id));
    return [r.id, r.type, r.priority, r.desc, r.story, r.uc, tests.map((t) => t.id).join(', '),
      uniq(tests.map((t) => t.level.split(' ')[0])).join(', '), uniq(runs.map((x) => x.version)).join(', '), result,
      `Pass ${c.Pass} / Fail ${c.Fail} / Blocked ${c.Blocked} / Not Run ${c['Not Run']}`, bugs.join(', ') || '–',
      retests.map((e) => `${e.id} ${e.version}: ${e.status}`).join('; ') || '–', uniq(runs.map((x) => x.evidence)).join('; ') || '–'];
  });
  const ws = table(wb, 'RTM', [
    ['Req ID', 9], ['Tür', 7], ['Öncelik', 10], ['Açıklama', 48], ['Story / AC', 14], ['Use Case', 13], ['Test ID\'leri', 34], ['Seviye', 18],
    ['Sürüm', 10], ['Sonuç', 11], ['Sonuç dağılımı', 26], ['Bug ID', 14], ['Retest', 28], ['Kanıt', 50],
  ], rows);
  statusColumn(ws, 'J', 2, rows.length + 1, [...STATUSES, 'Kısmi']);
  table(wb, 'Test→Req', [['Test ID', 12], ['Seviye', 22], ['Amaç', 48], ['Req ID', 30], ['Story / AC', 26], ['Use Case', 16]],
    testCases.map((t) => [t.id, t.level, t.purpose, t.req.join(', '), t.story, t.uc]));
  const last = rows.length + 1;
  const types = ['FR', 'NFR', 'BR'];
  const s = table(wb, 'Özet', [['Tür', 12], ['Gereksinim sayısı', 14], ['Testi tanımlı', 14], ['Gereksinim kapsamı', 16], ['Sonucu Pass', 14], ['Sonucu Fail', 14], ['Kısmi / Blocked / Not Run', 18]], [
    ...types.map((t, i) => {
      const r = i + 2, of = rows.filter((x) => x[1] === t);
      const pass = of.filter((x) => x[9] === 'Pass').length, fail = of.filter((x) => x[9] === 'Fail').length;
      return [t, f(`COUNTIF(RTM!$B$2:$B$${last},A${r})`, of.length), f(`COUNTIFS(RTM!$B$2:$B$${last},A${r},RTM!$G$2:$G$${last},"TC-*")`, of.length),
        f(`C${r}/B${r}`, 1), f(`COUNTIFS(RTM!$B$2:$B$${last},A${r},RTM!$J$2:$J$${last},"Pass")`, pass),
        f(`COUNTIFS(RTM!$B$2:$B$${last},A${r},RTM!$J$2:$J$${last},"Fail")`, fail), f(`B${r}-E${r}-F${r}`, of.length - pass - fail)];
    }),
    ['Toplam', ...['B', 'C'].map((c) => f(`SUM(${c}2:${c}4)`, rows.length)), f('C5/B5', 1),
      f('SUM(E2:E4)', rows.filter((x) => x[9] === 'Pass').length), f('SUM(F2:F4)', rows.filter((x) => x[9] === 'Fail').length),
      f('SUM(G2:G4)', rows.filter((x) => !['Pass', 'Fail'].includes(x[9])).length)],
  ]);
  s.getColumn(4).numFmt = '0%';
  table(wb, 'Varsayımlar', [['ID', 8], ['Konu', 50], ['Varsayım', 70], ['İşveren kararı (12.12.2026)', 34]], assumptions);
  await wb.xlsx.writeFile(path.join(planDir, 'Traceability_Matrix.xlsx'));
}
console.log('XLSX üretildi:', { test: testCases.length, yürütme: executions.length, sürümler: versions });

// ---------------------------------------------------------- Bug report
{
  const { bugs } = await import('./data/bugs.mjs');
  const wb = newBook();
  const ws = table(wb, 'Bug_Report', [
    ['Bug ID', 9], ['Issue', 40], ['Gereksinim', 15], ['Test', 11], ['Başlık', 34], ['Tespit sürümü', 9], ['Ortam', 28], ['Yeniden üretim adımları', 44], ['Beklenen', 34], ['Gerçek', 38],
    ['Severity', 10], ['Priority', 9], ['Sorumlu', 18], ['Durum', 12], ['Kanıt', 34], ['Kök neden', 40], ['Düzeltme commit\'i', 14], ['Düzeltilen sürüm', 11], ['Retest sonucu', 12],
  ], bugs.map((b) => [b.id, { text: b.issue, hyperlink: b.issue }, b.req, b.test, b.title, b.found, b.env, b.steps, b.expected, b.actual, b.severity, b.priority,
    'Tunahan Karabulut', b.status, b.evidence, b.cause, b.fixCommit || '–', b.fixed || '–', b.retest]));
  const last = bugs.length + 1;
  for (let r = 2; r <= last; r++) {
    ws.getCell(`K${r}`).dataValidation = { type: 'list', formulae: ['"Critical,High,Medium,Low"'] };
    ws.getCell(`L${r}`).dataValidation = { type: 'list', formulae: ['"P1,P2,P3,P4"'] };
    ws.getCell(`N${r}`).dataValidation = { type: 'list', formulae: ['"New,Assigned,In Progress,Resolved,Retest,Closed,Reopened"'] };
  }
  statusColumn(ws, 'S', 2, last);
  const open = (b) => !['Resolved', 'Closed'].includes(b.status);
  table(wb, 'Özet', [['Severity', 14], ['Toplam', 10], ['Düzeltilmemiş', 14], ['Düzeltilmiş (Resolved + Closed)', 18]], [
    ...['Critical', 'High', 'Medium', 'Low'].map((s, i) => {
      const r = i + 2, of = bugs.filter((b) => b.severity === s);
      return [s, f(`COUNTIF(Bug_Report!$K$2:$K$${last},A${r})`, of.length), f(`B${r}-D${r}`, of.filter(open).length),
        f(`COUNTIFS(Bug_Report!$K$2:$K$${last},A${r},Bug_Report!$N$2:$N$${last},"Closed")+COUNTIFS(Bug_Report!$K$2:$K$${last},A${r},Bug_Report!$N$2:$N$${last},"Resolved")`, of.length - of.filter(open).length)];
    }),
    ['Toplam', f('SUM(B2:B5)', bugs.length), f('SUM(C2:C5)', bugs.filter(open).length), f('SUM(D2:D5)', bugs.filter((b) => !open(b)).length)],
  ]);
  await wb.xlsx.writeFile(path.join(root, '07_Defect_Management/Bug_Report.xlsx'));
}
