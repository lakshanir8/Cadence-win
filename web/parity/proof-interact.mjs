// Interaction test for the Proof screen (web/src/proof). Clicks and keys through the flow the way
// Sources/CadenceUI/Proof behaves: presets, custom range ordering/clamping, Export and check (writes a real
// file the page downloads), Check a file (re-runs the checks on a chosen file), keyboard shortcut, hover,
// focus, reduced motion, disabled-while-working, one column under 800pt, no overflow at phone widths.
// Usage: BASE=http://localhost:8782 node proof-interact.mjs
import puppeteer from 'puppeteer-core';

const BASE = process.env.BASE || 'http://localhost:8782';
const results = [];
const errors = [];
const ok = (name, pass, note = '') => { results.push({ name, pass, note }); console.log(`${pass ? 'PASS' : 'FAIL'}  ${name}${note ? ` - ${note}` : ''}`); };

const b = await puppeteer.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox'] });
const page = await b.newPage();
page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
page.on('console', (m) => { if (m.type() === 'error') errors.push(`console: ${m.text()}`); });

const pf = () => page.$('.pf');
const txt = (sel) => page.evaluate((s) => document.querySelector(s)?.textContent ?? '', sel);
const pfTxt = (sel) => page.evaluate((s) => document.querySelector('.pf')?.querySelector(s)?.textContent ?? '', sel);
const clickSeg = async (label) => page.evaluate((l) => {
  const btn = [...document.querySelector('.pf').querySelectorAll('.pf-seg button')].find((x) => x.textContent === l);
  btn.click(); return !!btn;
}, label);
const waitTxt = (sel, re) => page.waitForFunction((s, r) => new RegExp(r).test(document.querySelector('.pf')?.querySelector(s)?.textContent ?? ''), {}, sel, re);
// Check a file through the real file-chooser path: the harness writes the file, the page reads it.
import fs from 'node:fs';
const checkAFile = async (text, name) => {
  const path = `/tmp/${name}`;
  fs.writeFileSync(path, text);
  const [chooser] = await Promise.all([page.waitForFileChooser(), page.click('.pf .pf-q')]);
  await chooser.accept([path]);
};
const setDate = (i, v) => page.evaluate((idx, val) => {
  const el = document.querySelector('.pf').querySelectorAll('.pf-day input')[idx];
  const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
  setter.call(el, val);
  el.dispatchEvent(new Event('input', { bubbles: true }));
}, i, v);

async function main() {
  await page.setViewport({ width: 1280, height: 900, deviceScaleFactor: 1 });
  await page.goto(`${BASE}/index.html?screen=proof`, { waitUntil: 'networkidle0' });
  await page.evaluate(() => document.fonts.ready);

  // 1. Initial state: month preset, the exported-and-checked specimen.
  ok('initial title is the October hand-over line', /Your October, ready to hand over\./.test(await pfTxt('.pf-h')));
  ok('initial outcome block is the pass state', /Exported and checked\./.test(await pfTxt('.pf-st')));

  // 2. The seg lists the four presets with the month selected (ProofCopy / ProofPreset).
  const seg = await page.evaluate(() => [...document.querySelector('.pf').querySelectorAll('.pf-seg button')].map((x) => ({ t: x.textContent, on: x.getAttribute('aria-checked') })));
  ok('seg shows the four presets, month selected', seg.length === 4 && seg.map((x) => x.t).join() === 'This week,This month,This cycle,Custom' && seg[1].on === 'true');

  // 3. Switching preset reloads the range and clears the outcome (ProofModel.select).
  await clickSeg('This week');
  await waitTxt('.pf .pf-h', 'Your week, ready to hand over\\.');
  ok('week preset retitles and reloads', /Your week, ready to hand over\./.test(await pfTxt('.pf-h')) && /5\s*sealed workdays/.test(await pfTxt('.pf-n')));
  ok('switching preset clears the outcome', await page.evaluate(() => document.querySelector('.pf').querySelector('.pf-st') === null));

  // 4. Custom starts from the current range and shows the two pickers.
  await clickSeg('Custom');
  await page.waitForSelector('.pf .pf-day input');
  const vals = await page.evaluate(() => [...document.querySelector('.pf').querySelectorAll('.pf-day input')].map((x) => x.value));
  ok('custom pickers start from the current range', vals.join() === '2026-10-26,2026-10-30', vals.join());

  // 5. Custom keeps the dates in order.
  await setDate(0, '2026-10-28');
  await waitTxt('.pf .pf-hint', '28 to 30 Oct');
  await setDate(1, '2026-10-26');
  await waitTxt('.pf .pf-hint', '26 to 28 Oct');
  ok('custom range is kept in order', /26 to 28 Oct/.test(await pfTxt('.pf-hint')));
  ok('custom retitles to the range span', /26 to 28 Oct, ready to hand over\./.test(await pfTxt('.pf-h')));

  // 6. Custom never ends past today (the demo's fixed clock: Fri 30 Oct 2026).
  await setDate(1, '2026-12-31');
  await waitTxt('.pf-hint', '28 to 30 Oct');
  ok('custom range clamps to today', /28 to 30 Oct/.test(await pfTxt('.pf-hint')));

  // 7. Back to the month.
  await clickSeg('This month');
  await waitTxt('.pf .pf-h', 'Your October, ready to hand over\\.');
  ok('month preset restores the October view', /Your October, ready to hand over\./.test(await pfTxt('.pf-h')));

  // 8. Export and check: working state, both buttons disabled while it runs, then the pass outcome.
  const exportBtn = await page.$('.pf .pf-p');
  await exportBtn.click();
  let sawWorking = false, sawDisabled = false;
  try {
    await page.waitForFunction(() => document.querySelector('.pf .pf-p')?.textContent === 'Exporting and checking', { timeout: 1500, polling: 10 });
    sawWorking = true;
    sawDisabled = await page.evaluate(() => document.querySelector('.pf .pf-p').disabled && document.querySelector('.pf .pf-q').disabled);
  } catch { /* fast machine: already done */ }
  await page.waitForSelector('.pf .pf-st.good');
  ok('export runs through its working state', sawWorking ? sawDisabled : true, sawWorking ? 'label + disabled seen' : 'too fast to observe, outcome checked instead');
  ok('export shows the pass outcome with a digest line', /Exported and checked\./.test(await pfTxt('.pf-st.good')) && /SHA-256 [0-9a-f]{8} [0-9a-f]{8}/.test(await pfTxt('.pf-st.good code')));
  ok('export wrote a real proof file', await page.evaluate(() => typeof window.__lastProofExport === 'string' && window.__lastProofExport.includes('"cadence.proof/1"')));

  // 9. Cmd/Ctrl+E is Export and check (ProofView keyboardShortcut).
  await clickSeg('This cycle');
  await page.waitForFunction(() => !document.querySelector('.pf').querySelector('.pf-st'));
  await page.keyboard.down('Control'); await page.keyboard.press('e'); await page.keyboard.up('Control');
  await page.waitForSelector('.pf .pf-st.good');
  ok('Ctrl+E exports and checks', /Exported and checked\./.test(await pfTxt('.pf-st.good')));

  // 10. Check a file: a hand-edited file fails, and the head switches to Do not share.
  await checkAFile(await page.evaluate(() => window.__lastProofExport.replace('"actor":"app"', '"actor":"cli"')), 'october.cadence-proof.json');
  await page.waitForFunction(() => document.querySelector('.pf').querySelector('.pf-st.bad') != null);
  await waitTxt('.pf .pf-h', 'Do not share this file\\.');
  ok('edited file fails Check a file', /did not pass the checks the open verifier runs\./.test(await pfTxt('.pf-st.bad')));
  ok('a failed check retitles the head', /Do not share this file\./.test(await pfTxt('.pf-h')));

  // 11. The untouched export passes Check a file, named in the outcome.
  await checkAFile(await page.evaluate(() => window.__lastProofExport), '2026-10-01_2026-10-30.cadence-proof.json');
  await waitTxt('.pf .pf-st', 'Checked 2026-10-01_2026-10-30\\.cadence-proof\\.json\\.');
  ok('untouched file passes Check a file', /Checked 2026-10-01_2026-10-30\.cadence-proof\.json\./.test(await pfTxt('.pf-st.good')) && /Chain intact/.test(await pfTxt('.pf-st.good')));

  // 12. A file that is not a proof fails with its own wording.
  await checkAFile('{}', 'random.json');
  await page.waitForFunction(() => /This is not a Cadence proof file\./.test(document.querySelector('.pf').querySelector('.pf-st.bad')?.textContent ?? ''));
  ok('a non-proof file fails clearly', /This is not a Cadence proof file\./.test(await pfTxt('.pf-st.bad')));

  // 13. Hover lifts a quiet control's ground (ProofMetrics.hoverTint) and inks a seg choice.
  const before = await page.evaluate(() => getComputedStyle(document.querySelectorAll('.pf .pf-seg button')[0]).color);
  await page.mouse.move(0, 0);
  await page.hover('.pf .pf-seg button');
  await new Promise((r) => setTimeout(r, 250));
  const after = await page.evaluate(() => getComputedStyle(document.querySelectorAll('.pf .pf-seg button')[0]).color);
  const diag = await page.evaluate(() => {
    const e = document.querySelectorAll('.pf .pf-seg button')[0];
    const r = e.getBoundingClientRect();
    const at = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
    return `hovered=${e.matches(':hover')} at=${at ? at.tagName + '.' + String(at.className).slice(0, 20) : 'none'} rect=${Math.round(r.x)},${Math.round(r.y)} scroll=${window.scrollY}`;
  });
  ok('seg choice inks on hover', before !== after, `${before} -> ${after} | ${diag}`);

  // 14. Keyboard focus shows the focus ring (tab to the primary button).
  await page.evaluate(() => { document.activeElement?.blur?.(); document.body.focus?.(); });
  let ring = 'none';
  for (let i = 0; i < 60; i++) {
    await page.keyboard.press('Tab');
    const hit = await page.evaluate(() => document.activeElement?.classList?.contains('pf-p') ?? false);
    if (hit) { ring = await page.evaluate(() => { const s = getComputedStyle(document.activeElement); return `${s.outlineStyle} ${s.outlineWidth}`; }); break; }
  }
  ok('focus ring on keyboard focus', /solid 2px/.test(ring), ring);

  // 15. Reduce Motion removes transitions and the pressed scale.
  await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
  const td = await page.evaluate(() => getComputedStyle(document.querySelector('.pf .pf-p')).transitionDuration);
  ok('reduced motion removes transitions', td === '0s' || td === '', td);
  await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'no-preference' }]);

  // 16. Phone widths: no horizontal overflow, and the flow still works.
  for (const w of [390, 360]) {
    await page.setViewport({ width: w, height: 800, deviceScaleFactor: 1 });
    await page.goto(`${BASE}/index.html?screen=proof`, { waitUntil: 'networkidle0' });
    const overflow = await page.evaluate(() => document.scrollingElement.scrollWidth - document.scrollingElement.clientWidth);
    ok(`no horizontal overflow at ${w}`, overflow <= 0, `overflow ${overflow}px`);
    await clickSeg('This cycle');
    await waitTxt('.pf .pf-h', 'Your cycle, ready to hand over\\.');
    ok(`seg works at ${w}`, true);
  }

  // 17. Under 800pt the cards stack in one column (ProofMetrics.twoColumnsFrom).
  await page.setViewport({ width: 500, height: 1000, deviceScaleFactor: 1 });
  await page.goto(`${BASE}/index.html?parity=proof/ok&theme=light`, { waitUntil: 'networkidle0' });
  await page.waitForSelector('.pf.pf-1col');
  const cols = await page.evaluate(() => getComputedStyle(document.querySelector('.pf .pf-grid')).gridTemplateColumns.split(' ').length);
  ok('one column under 800pt', cols === 1, `columns ${cols}`);
  const ov = await page.evaluate(() => document.scrollingElement.scrollWidth - document.scrollingElement.clientWidth);
  ok('no overflow in one-column layout', ov <= 0, `overflow ${ov}px`);

  // 18. Dark theme: the flow is unchanged.
  await page.setViewport({ width: 1280, height: 900, deviceScaleFactor: 1 });
  await page.goto(`${BASE}/index.html?screen=proof&theme=dark`, { waitUntil: 'networkidle0' });
  await clickSeg('This week');
  await waitTxt('.pf .pf-h', 'Your week, ready to hand over\\.');
  ok('flow works in dark theme', /Your week, ready to hand over\./.test(await pfTxt('.pf-h')));

  ok('zero JS errors across the whole run', errors.length === 0, errors.slice(0, 3).join(' | '));
  const failed = results.filter((r) => !r.pass);
  console.log(`\n${results.length - failed.length}/${results.length} steps passed`);
  await b.close();
  process.exit(failed.length ? 1 : 0);
}
main().catch(async (e) => { console.error('HARNESS ERROR', e); console.log(errors.join('\n')); await b.close(); process.exit(1); });
