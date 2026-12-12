// Ham sonuçlardaki makineye özgü mutlak yolları depo köküne göre kısaltır (içerik değişmez).
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const dir = path.join(root, '05_Dynamic_Testing/results', process.argv[2]);
const variants = [root.replaceAll('\\', '/'), root.replaceAll('\\', '\\\\'), root.replaceAll('\\', '\\\\\\\\')];
for (const name of readdirSync(dir)) {
  const file = path.join(dir, name);
  writeFileSync(file, variants.reduce((text, v) => text.replaceAll(v, '<depo>'), readFileSync(file, 'utf8')));
}
