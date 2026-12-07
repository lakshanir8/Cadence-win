import { expect, type Page } from '@playwright/test';

/** Collects page errors so every spec can assert the screen threw nothing. */
export function watchErrors(page: Page): string[] {
  const errs: string[] = [];
  page.on('pageerror', (e) => errs.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  return errs;
}
export async function openScreen(page: Page, screen: string, theme: 'light' | 'dark' = 'light') {
  await page.goto(`/?screen=${screen}&theme=${theme}`);
  await expect(page.locator('h1.app-h1')).toBeVisible();
}
/** The sentence-case, no-dash copy rule from the Mac suite (StringCatalogTests, every *CopyRules test). */
export const EM_DASH = /\u2014|\u2013/;
