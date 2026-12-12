// docs-src/**/*.md → aynı göreli yolda PDF. Kullanım: node build-pdf.mjs [ad-filtresi]
import { readFileSync, readdirSync, mkdirSync, existsSync, writeFileSync, rmSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';
import { marked } from 'marked';
import puppeteer from 'puppeteer-core';
import { requirements, assumptions } from './data/requirements.mjs';
import { risks } from './data/risks.mjs';
import { testCases } from './data/testcases.mjs';
import { reportTables } from './report-tables.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const src = path.join(root, 'docs-src');
const browserPath = [process.env.CHROME_PATH,
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Google/Chrome/Application/chrome.exe', '/usr/bin/google-chrome'].find((p) => p && existsSync(p));

const cell = (v) => String(v).replace(/\|/g, '\\|').replace(/</g, '&lt;');
const md = (head, rows) => [head, head.map(() => '---'), ...rows].map((r) => `| ${r.map(cell).join(' | ')} |`).join('\n');
const level = (s) => (s >= 15 ? 'Yüksek' : s >= 8 ? 'Orta' : 'Düşük');
const execFile = path.join(root, 'tools/docs/data/executions.json');
const executions = existsSync(execFile) ? JSON.parse(readFileSync(execFile, 'utf8')) : [];

/** Belgelerdeki <!-- @table ad arg --> yer tutucuları ortak veriden doldurulur. */
const tables = {
  assumptions: () => md(['ID', 'Konu', 'Varsayım', 'İşveren kararı (12.12.2026)'], assumptions),
  risks: () => md(['ID', 'Risk', 'O', 'E', 'Skor', 'Seviye', 'Azaltma'], [...risks].sort((a, b) => b.p * b.i - a.p * a.i)
    .map((r) => [r.id, r.risk, r.p, r.i, r.p * r.i, level(r.p * r.i), r.mitigation])),
  coverage: () => md(['Req ID', 'Gereksinim', 'Öncelik', 'Testler'], requirements.map((r) => [r.id, r.desc, r.priority,
    testCases.filter((t) => t.req.includes(r.id)).map((t) => t.id.replace('TC-', '')).join(', ')])),
  catalog: (prefix) => md(['Test ID', 'Gereksinim', 'Amaç', 'Teknik', 'Öncelik'], testCases.filter((t) => t.id.startsWith(prefix))
    .map((t) => [t.id, t.req.join(', '), t.purpose, t.technique, t.prio])),
  results: (prefix, version) => md(['Test ID', 'Gereksinim', 'Amaç', 'Gerçek sonuç', 'Durum'], testCases.filter((t) => t.id.startsWith(prefix) && (!t.since || t.since <= version)).map((t) => {
    const e = executions.find((x) => x.id === t.id && x.version === version);
    return [t.id, t.req.join(', '), t.purpose, e?.actual ?? '–', e?.status ?? 'Not Run'];
  })),
  ...reportTables({ root, md, executions, requirements }),
};
const expand = (text) => text.replace(/<!-- @table (\S+)(?: (\S+))?(?: (\S+))?(?: (\S+))? -->/g, (_, n, a, b, c) => tables[n](a, b, c));

const css = `
@page { size: A4; margin: 18mm 15mm 18mm 15mm; }
body { font-family: "Segoe UI", "DejaVu Sans", Arial, sans-serif; font-size: 9.6pt; line-height: 1.42; color: #1a1a1a; }
h1 { font-size: 19pt; color: #1f4e78; border-bottom: 2.5px solid #1f4e78; padding-bottom: 5px; margin: 0 0 10px; }
h2 { font-size: 13.5pt; color: #1f4e78; margin: 20px 0 6px; break-after: avoid; }
h3 { font-size: 11pt; color: #2e75b6; margin: 14px 0 5px; break-after: avoid; }
table { border-collapse: collapse; width: 100%; margin: 7px 0 11px; font-size: 8.2pt; }
th { background: #1f4e78; color: #fff; text-align: left; }
th, td { border: 1px solid #bfbfbf; padding: 3px 5px; vertical-align: top; overflow-wrap: break-word; }
tr { break-inside: avoid; } thead:not(:has(th:not(:empty))) { display: none; } .id { white-space: nowrap; } tbody tr:nth-child(even) { background: #f5f8fb; }
thead { display: table-header-group; }
code { font-family: Consolas, monospace; font-size: 8.6pt; background: #f1f3f5; padding: 0 2px; }
pre { background: #f6f8fa; border: 1px solid #ddd; padding: 7px; white-space: pre-wrap; break-inside: avoid; }
blockquote { border-left: 4px solid #f0ad4e; background: #fff8ec; margin: 8px 0; padding: 5px 11px; }
img { max-width: 100%; display: block; margin: 6px auto; }`;

const filter = process.argv[2];
const files = readdirSync(src, { recursive: true }).map(String).filter((p) => p.endsWith('.md') && (!filter || p.includes(filter)));
const browser = await puppeteer.launch({ executablePath: browserPath, headless: true, args: ['--allow-file-access-from-files'] });
try {
  for (const rel of files) {
    const text = expand(readFileSync(path.join(src, rel), 'utf8'));
    const title = /^# (.+)$/m.exec(text)?.[1] ?? rel;
    const html = `<!doctype html><html lang="tr"><head><meta charset="utf-8"><title>${title}</title><style>${css}</style></head><body>${marked.parse(text).replace(/<td>((?:TC-)?(?:FR|NFR|BR|A|R|U|I|S|N|UAT|BUG|CR|US)-\d+)<\/td>/g, '<td class="id">$1</td>')}</body></html>`;
    const tmp = path.join(src, rel.replace(/\.md$/, '.tmp.html')); // göreli görseller çözülsün diye kaynağın yanında
    writeFileSync(tmp, html);
    const page = await browser.newPage();
    await page.goto(pathToFileURL(tmp).href, { waitUntil: 'load' });
    const out = path.join(root, rel.replace(/\.md$/, '.pdf'));
    mkdirSync(path.dirname(out), { recursive: true });
    const small = 'font-size:7px;color:#666;width:100%;padding:0 15mm;font-family:Segoe UI,DejaVu Sans,Arial;';
    await page.pdf({ path: out, format: 'A4', printBackground: true, displayHeaderFooter: true, preferCSSPageSize: true,
      headerTemplate: `<div style="${small}">RotaYük | Yazılım Doğrulama ve Geçerleme (2026–2027 Güz)</div>`,
      footerTemplate: `<div style="${small}display:flex;justify-content:space-between"><span>${title}</span><span>Sayfa <span class="pageNumber"></span> / <span class="totalPages"></span></span></div>` });
    await page.close();
    rmSync(tmp);
    console.log('PDF:', path.relative(root, out));
  }
} finally {
  await browser.close();
}
