import { randomUUID } from "node:crypto";
import { mkdirSync, writeFileSync } from "node:fs";
import { test as base, type BrowserContext, type Page } from "@playwright/test";

export { expect, type APIRequestContext, type Browser, type Page } from "@playwright/test";

/** Sayfa değişirken istemci sayaçlarını sekmenin sessionStorage'ında biriktirir. */
function keepCoverageAcrossNavigations() {
  type Coverage = Record<string, unknown>;
  const scope = globalThis as { __coverage__?: Coverage };
  addEventListener("pagehide", () => {
    if (!scope.__coverage__) return;
    const parts: Coverage[] = JSON.parse(sessionStorage.getItem("cov") ?? "[]");
    sessionStorage.setItem("cov", JSON.stringify([...parts, scope.__coverage__]));
  });
}

async function saveCoverage(page: Page) {
  if (page.isClosed() || !page.url().startsWith("http")) return;
  const parts = await page.evaluate(() => {
    const current = (globalThis as { __coverage__?: object }).__coverage__;
    return [...JSON.parse(sessionStorage.getItem("cov") ?? "[]"), ...(current ? [current] : [])] as object[];
  });
  mkdirSync(".cov", { recursive: true });
  for (const part of parts) writeFileSync(`.cov/system-client-${randomUUID()}.json`, JSON.stringify(part));
}

/** COVERAGE=1 iken testte açılan her tarayıcı bağlamının istemci kapsamını toplar. */
export const test = base.extend<{ collectCoverage: void }>({
  collectCoverage: [
    async ({ browser, context }, run) => {
      if (!process.env.COVERAGE) return run();
      const contexts: BrowserContext[] = [context];
      await context.addInitScript(keepCoverageAcrossNavigations);
      const original = browser.newContext.bind(browser);
      browser.newContext = async (options) => {
        const created = await original(options);
        await created.addInitScript(keepCoverageAcrossNavigations);
        contexts.push(created);
        return created;
      };
      await run();
      browser.newContext = original;
      for (const c of contexts) for (const page of c.pages()) await saveCoverage(page);
    },
    { auto: true },
  ],
});
