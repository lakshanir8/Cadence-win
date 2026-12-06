// E4 Insights interaction check. Usage: BASE=http://localhost:8784 node e4-insights-interact.mjs
import puppeteer from 'puppeteer-core';
const b = await puppeteer.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox'] });
let fails = 0;
const ok = (n, c, x = '') => { console.log((c ? 'PASS ' : 'FAIL ') + n + (x ? ' ' + x : '')); if (!c) fails++; };
for (const [W, H] of [[1280, 900], [390, 844], [360, 800]]) {
  console.log(`--- ${W}x${H}`);
  const p = await b.newPage(); const errs = [];
  p.on('pageerror', (e) => errs.push(String(e))); p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  await p.setViewport({ width: W, height: H });
  await p.goto(`${process.env.BASE}/index.html?screen=insightsx`); await p.evaluate(() => document.fonts.ready);
  const sel = () => p.$$eval('.in-x-col .seg button', (bs) => bs.filter((x) => x.getAttribute('aria-pressed') === 'true').map((x) => x.textContent));
  const twinText = (id) => p.$eval(`section[aria-label="${id}"] .twin`, (x) => x.textContent);
  const hasTable = (id) => p.$(`section[aria-label="${id}"] table.in-x-tbl`).then((x) => !!x);
  ok('Week selected first', (await sel())[0] === 'Week');
  ok('Plan starts as chart', !(await hasTable('Plan')) && (await twinText('Plan')) === 'Show table');
  await p.click('section[aria-label="Plan"] .twin');
  ok('Plan Show table swaps to table', (await hasTable('Plan')) && (await twinText('Plan')) === 'Show chart');
  ok('Reviews unaffected', !(await hasTable('Reviews')));
  ok('table has header + rows', (await p.$$eval('section[aria-label="Plan"] tbody tr', (r) => r.length)) >= 1 && (await p.$$eval('section[aria-label="Plan"] th', (r) => r.length)) >= 2);
  await p.click('section[aria-label="Plan"] .twin');
  ok('Show chart swaps back', !(await hasTable('Plan')) && (await twinText('Plan')) === 'Show table');
  await p.click('section[aria-label="Reviews"] .twin'); await p.click('section[aria-label="Day shape"] .twin');
  await p.click('.in-x-col .seg button:nth-child(3)');
  ok('Cycle selected', (await sel())[0] === 'Cycle');
  ok('tables kept across range (Swift keeps the set)', (await hasTable('Reviews')) && (await hasTable('Day shape')) && !(await hasTable('Plan')));
  await p.click('.in-x-col .seg button:nth-child(2)');
  ok('Month selected', (await sel())[0] === 'Month');
  const before = await p.$eval('.in-x-col .title', (x) => x.textContent);
  await p.click('.in-x-col .seg button:nth-child(2)');
  ok('same range is a no-op', (await sel())[0] === 'Month' && before === (await p.$eval('.in-x-col .title', (x) => x.textContent)));
  // keyboard
  await p.focus('section[aria-label="Streak"] .twin'); await p.keyboard.press('Space');
  ok('Space toggles table', await hasTable('Streak'));
  ok('focus stays on the twin', await p.evaluate(() => document.activeElement?.classList.contains('twin') && document.activeElement.textContent === 'Show chart'));
  await p.keyboard.press('Enter');
  ok('Enter toggles back', !(await hasTable('Streak')));
  await p.keyboard.press('Tab'); await p.keyboard.down('Shift'); await p.keyboard.press('Tab'); await p.keyboard.up('Shift');
  ok('focus ring drawn on keyboard focus', await p.evaluate(() => getComputedStyle(document.activeElement).outlineStyle === 'solid'));
  await p.focus('.in-x-col .seg button:nth-child(1)'); await p.keyboard.press('Enter');
  ok('Enter selects Week via keyboard', (await sel())[0] === 'Week');
  // hover
  if (W > 800) {
    const c0 = await p.$eval('.in-x-col .seg button:nth-child(3)', (x) => getComputedStyle(x).color);
    await p.hover('.in-x-col .seg button:nth-child(3)'); await new Promise((r) => setTimeout(r, 250));
    const c1 = await p.$eval('.in-x-col .seg button:nth-child(3)', (x) => getComputedStyle(x).color);
    ok('segment hover darkens label', c0 !== c1, `${c0} -> ${c1}`);
    const t0 = await p.$eval('section[aria-label="Plan"] .twin', (x) => getComputedStyle(x).color);
    await p.hover('section[aria-label="Plan"] .twin'); await new Promise((r) => setTimeout(r, 250));
    ok('twin hover darkens label', t0 !== (await p.$eval('section[aria-label="Plan"] .twin', (x) => getComputedStyle(x).color)));
  }
  // forming
  await p.click('.in-x-demo input');
  ok('forming page shows its title', (await p.$eval('.in-x-col .title', (x) => x.textContent)) === 'Your patterns are still forming.');
  ok('forming card + streak only', (await p.$$('section[aria-label="Your patterns"]')).length === 1 && (await p.$$('.in-x-card')).length === 2);
  ok('Tempo beside words only when wide', (await p.$$('.in-x-card .r.tempo svg')).length === (W >= 880 ? 1 : 0), `w=${W}`);
  await p.click('.in-x-demo input');
  ok('overflow: no horizontal scroll', await p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), await p.evaluate(() => document.documentElement.scrollWidth + '/' + window.innerWidth));
  ok('0 JS errors', errs.length === 0, errs.join('|'));
  await p.screenshot({ path: `out/e4-after-${W}.png`, fullPage: false });
  await p.close();
}
await b.close(); console.log(fails ? `FAILED ${fails}` : 'ALL PASS'); process.exit(fails ? 1 : 0);
