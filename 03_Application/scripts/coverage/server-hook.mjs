/** `next start` sürecindeki sayaçları düzenli olarak diske yazar (NODE_OPTIONS=--import ile yüklenir). */
import { mkdirSync, writeFileSync } from "node:fs";

mkdirSync(".cov", { recursive: true });
setInterval(() => {
  if (globalThis.__coverage__) writeFileSync(`.cov/system-server-${process.pid}.json`, JSON.stringify(globalThis.__coverage__));
}, 1000).unref();
