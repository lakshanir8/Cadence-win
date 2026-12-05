// Renders each rebuilt component alone (no page chrome) at 1x and writes PNGs to ./out.
// Usage: BASE=http://localhost:8766 CHROME=/usr/bin/google-chrome node shoot.mjs keys.json
import puppeteer from 'puppeteer-core';
import fs from 'node:fs';
const keys = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
fs.mkdirSync('out', { recursive: true });
const b = await puppeteer.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox'] });
const page = await b.newPage();
await page.setViewport({ width: 2400, height: 1200, deviceScaleFactor: 1 });
for (const k of keys) for (const th of ['light', 'dark']) {
  await page.goto(`${process.env.BASE}/index.html?parity=${encodeURIComponent(k)}&theme=${th}`);
  await page.evaluate(() => document.fonts.ready);
  await new Promise((r) => setTimeout(r, 150));
  const el = await page.$('#parity');
  const box = await el.boundingBox();
  await el.screenshot({ path: `out/${k.replace('/', '__')}-${th}.png` });
  fs.writeFileSync(`out/${k.replace('/', '__')}-${th}.json`, JSON.stringify(box));
}
await b.close();
