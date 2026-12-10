// Interaction test for FirstRun: clicks and keys through the whole flow, the way a person would, and checks each
// step against the Swift model (Sources/CadenceUI/FirstRun). Pass/fail per step; fails on any JS error.
// Usage: BASE=http://localhost:8783 node src/firstrun/firstrun.test.mjs
import puppeteer from 'puppeteer-core';

const BASE = process.env.BASE || 'http://localhost:8783';
const results = [];
const errors = [];
const ok = (name, cond, extra = '') => { results.push([cond ? 'PASS' : 'FAIL', name, extra]); };

const b = await puppeteer.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox'] });

async function newPage(width, height = 900) {
  const page = await b.newPage();
  await page.setViewport({ width, height, deviceScaleFactor: 1 });
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(`console: ${m.text()}`); });
  return page;
}

// The gallery card helpers: the six cards are sections step0..step5.
const card = (page, i) => page.$(`section[data-state="step${i}"] .fr-card`);
const headline = (page, i) => page.$eval(`section[data-state="step${i}"] .fr-h`, (el) => el.textContent);
const navButton = (page, i) =>
  page.$eval(`section[data-state="step${i}"] .fr-nav .fr-btn`, (el) => el.textContent).catch(() => null);
const clickText = async (page, i, sel, text) => {
  const clicked = await page.$$eval(
    `section[data-state="step${i}"] ${sel}`,
    (els, t) => {
      const el = els.find((e) => e.textContent.trim() === t);
      if (el) { el.click(); return true; }
      return false;
    },
    text
  );
  return clicked;
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// ---- Full flow at 1280: walk card 0 from Welcome to Finish, exercising pending/skip/approve/copy/toggles. ----
{
  const page = await newPage(1280);
  await page.goto(`${BASE}/index.html?screen=firstrun`, { waitUntil: 'networkidle0' });
  await page.evaluate(() => localStorage.removeItem('cadence-demo-setup-finished'));
  await page.reload({ waitUntil: 'networkidle0' });
  await page.evaluate(() => document.fonts.ready);

  ok('welcome: Back disabled on step 1', await page.$eval('section[data-state="step0"] .fr-link', (el) => el.disabled));
  ok('welcome: primary is "Get started"', (await navButton(page, 0)) === 'Get started');
  ok('welcome: bars read "Step 1 of 6"', (await page.$eval('section[data-state="step0"] .fr-bars', (el) => el.getAttribute('aria-label'))) === 'Step 1 of 6');

  // Keyboard: Cmd/Ctrl+Return activates the primary (Swift .keyboardShortcut(.return, .command)).
  await page.$eval('section[data-state="step0"] .fr-nav .fr-btn', (el) => el.focus());
  await page.keyboard.down('Control');
  await page.keyboard.press('Enter');
  await page.keyboard.up('Control');
  await sleep(250);
  ok('keyboard: Ctrl+Return advances to Your data', (await headline(page, 0)) === 'Your log lives here.');

  await clickText(page, 0, '.fr-nav .fr-btn', 'Continue');
  await sleep(250);
  ok('github: headline', (await headline(page, 0)) === 'Bring in your GitHub work?');
  ok('github: pending, so nav offers "Skip for now" (no Continue)', (await navButton(page, 0)) === 'Skip for now');
  await clickText(page, 0, '.fr-action .fr-btn', 'Approve this command');
  await sleep(250);
  ok('github: approved strip shows', await page.$eval('section[data-state="step0"]', (el) => el.textContent.includes('Approved. GitHub syncs on the next run of the collector agent.')));
  ok('github: after approval nav shows "Continue"', (await navButton(page, 0)) === 'Continue');

  await clickText(page, 0, '.fr-nav .fr-btn', 'Continue');
  await sleep(250);
  ok('claude: headline', (await headline(page, 0)) === 'Log your Claude Code sessions?');
  ok('claude: pending shows "Skip for now"', (await navButton(page, 0)) === 'Skip for now');
  await clickText(page, 0, '.fr-action .fr-btn', 'Copy the command');
  await sleep(250);
  ok('claude: copied strip shows', await page.$eval('section[data-state="step0"]', (el) => el.textContent.includes('Copied. Paste it in Terminal, then carry on here.')));
  ok('claude: after copy nav shows "Continue"', (await navButton(page, 0)) === 'Continue');

  await clickText(page, 0, '.fr-nav .fr-btn', 'Continue');
  await sleep(250);
  ok('history: headline', (await headline(page, 0)) === 'Start with some history?');
  await clickText(page, 0, '.fr-action .fr-btn', 'Copy the import command');
  await sleep(250);
  ok('history: copied strip shows', await page.$eval('section[data-state="step0"]', (el) => el.textContent.includes('Copied. Paste it in Terminal, then carry on here.')));

  await clickText(page, 0, '.fr-nav .fr-btn', 'Continue');
  await sleep(250);
  ok('permissions: headline', (await headline(page, 0)) === 'Two small permissions.');
  const toggles = await page.$$('section[data-state="step0"] .fr-switch');
  ok('permissions: two switches', toggles.length === 2);
  ok('permissions: login starts on, reminders off', await page.$$eval('section[data-state="step0"] .fr-switch', (els) => els[0].getAttribute('aria-checked') === 'true' && els[1].getAttribute('aria-checked') === 'false'));
  await toggles[0].click();
  await sleep(150);
  ok('permissions: login toggles off', await page.$$eval('section[data-state="step0"] .fr-switch', (els) => els[0].getAttribute('aria-checked') === 'false'));
  await page.$$eval('section[data-state="step0"] .fr-switch', (els) => els[1].click());
  await sleep(150);
  ok('permissions: reminders request grants and locks (Swift: disabled once allowed)', await page.$$eval('section[data-state="step0"] .fr-switch', (els) => els[1].getAttribute('aria-checked') === 'true' && els[1].disabled));

  ok('permissions: primary is "Finish"', (await navButton(page, 0)) === 'Finish');
  await clickText(page, 0, '.fr-nav .fr-btn', 'Finish');
  await sleep(250);
  ok('finish: first run closes (window replaced by Today in the app)', (await card(page, 0)) === null);
  ok('finish: setup finished recorded', await page.evaluate(() => localStorage.getItem('cadence-demo-setup-finished') === '1'));

  // Skip path on the card that starts at GitHub: skip records and advances without doing the action.
  await clickText(page, 2, '.fr-nav .fr-btn', 'Skip for now');
  await sleep(250);
  ok('skip: GitHub skip lands on Claude Code', (await headline(page, 2)) === 'Log your Claude Code sessions?');

  // Back path: the card starting at Your data goes back to Welcome.
  await clickText(page, 1, '.fr-link', 'Back');
  await sleep(250);
  ok('back: Your data back to Welcome', (await headline(page, 1)) === 'Hello. I keep time for your work.');

  ok('1280: no horizontal overflow', await page.evaluate(() => document.documentElement.scrollWidth <= 1280), `scrollWidth=${await page.evaluate(() => document.documentElement.scrollWidth)}`);
  await page.screenshot({ path: '/downloads/firstrun-flow-1280.png', fullPage: false });
  await page.close();
}

// ---- 390 and 360: no horizontal overflow, flow still operable. ----
for (const w of [390, 360]) {
  const page = await newPage(w, 800);
  await page.goto(`${BASE}/index.html?screen=firstrun`, { waitUntil: 'networkidle0' });
  await page.evaluate(() => document.fonts.ready);
  await sleep(300);
  ok(`${w}: no horizontal overflow`, await page.evaluate((vw) => document.documentElement.scrollWidth <= vw, w), `scrollWidth=${await page.evaluate(() => document.documentElement.scrollWidth)}`);
  await clickText(page, 0, '.fr-nav .fr-btn', 'Get started');
  await sleep(250);
  ok(`${w}: flow advances at phone width`, (await headline(page, 0)) === 'Your log lives here.');
  await page.screenshot({ path: `/downloads/firstrun-${w}.png`, fullPage: false });
  await page.close();
}

await b.close();

for (const [r, name, extra] of results) console.log(`${r}  ${name}${extra ? '  (' + extra + ')' : ''}`);
console.log(`\n${results.filter((r) => r[0] === 'PASS').length}/${results.length} passed, ${errors.length} JS errors`);
if (errors.length) { console.log('JS errors:'); errors.forEach((e) => console.log('  ' + e)); }
process.exit(results.some((r) => r[0] === 'FAIL') || errors.length ? 1 : 0);
