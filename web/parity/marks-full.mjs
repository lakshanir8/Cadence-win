// Renders each mark as its whole 34x26 chip (&full=1) into out/marks-full/. Usage: BASE=http://localhost:8771 node marks-full.mjs keys-marks.json
import puppeteer from 'puppeteer-core';
import fs from 'node:fs';
const keys = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
fs.mkdirSync('out/marks-full', { recursive: true });
const b = await puppeteer.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox'] });
const page = await b.newPage();
await page.setViewport({ width: 800, height: 400, deviceScaleFactor: 1 });
for (const k of keys) for (const th of ['light', 'dark']) {
  await page.goto(`${process.env.BASE}/index.html?parity=${encodeURIComponent(k)}&theme=${th}&full=1`);
  await page.evaluate(() => document.fonts.ready);
  await (await page.$('#parity')).screenshot({ path: `out/marks-full/${k.replace('/', '__')}-${th}.png` });
}
await b.close();
