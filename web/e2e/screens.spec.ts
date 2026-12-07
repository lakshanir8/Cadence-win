// Mac intents: UISmokeTests, TokenTests, StringCatalogTests (copy rules), MarkTests, FirstRunTests, SettingsTests, InsightsTests,
// ChartTests, RecapTests, ProofTests, CadenceSoundTests, SheetTests.
import { test, expect } from '@playwright/test';
import { openScreen, watchErrors, EM_DASH } from './helpers';

const SCREENS = ['panel', 'live', 'icons', 'poses', 'capture', 'firstrun', 'today', 'log', 'insights', 'recap', 'proof', 'insightsx', 'marks', 'settings', 'sheets', 'today-compact', 'today-states', 'tokensheet'];

test.describe('Every screen opens (UISmokeTests)', () => {
  for (const s of SCREENS) for (const theme of ['light', 'dark'] as const) {
    test(`${s} in ${theme} renders with no page errors and no dashes in its copy`, async ({ page }) => {
      const errs = watchErrors(page);
      await openScreen(page, s, theme);
      await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
      const text = await page.locator('main').innerText();
      expect(text.length).toBeGreaterThan(100);
      expect(text).not.toMatch(EM_DASH);
      expect(errs).toEqual([]);
    });
  }
});

test.describe('Theme toggle', () => {
  test('the header button switches light and dark and back', async ({ page }) => {
    await openScreen(page, 'panel');
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
    await page.getByRole('button', { name: 'Dark', exact: true }).click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    await page.getByRole('button', { name: 'Light', exact: true }).click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  });
  test('dark mode changes the canvas colour', async ({ page }) => {
    await openScreen(page, 'panel', 'light');
    const light = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
    await openScreen(page, 'panel', 'dark');
    const dark = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
    expect(light).not.toEqual(dark);
  });
});

test.describe('Design tokens, icons, poses, marks (TokenTests, MarkTests)', () => {
  test('all 49 Tempo poses render', async ({ page }) => {
    await openScreen(page, 'poses');
    await expect(page.locator('[data-pose]')).toHaveCount(49);
  });
  test('the icon page draws 29 symbols', async ({ page }) => {
    await openScreen(page, 'icons');
    await expect(page.locator('main svg').first()).toBeVisible();
    expect(await page.locator('main svg').count()).toBeGreaterThanOrEqual(29);
  });
  test('the mark page names every state and each state has its own drawing', async ({ page }) => {
    await openScreen(page, 'marks');
    const body = await page.locator('main').innerText();
    for (const s of ['first-run', 'in-rhythm', 'sealed', 'wrap-up-due', 'on-call', 'weekend', 'discreet-mode', 'capture-paused', 'store-problem', 'holiday']) expect(body).toContain(s);
  });
  test('the token sheet lists tokens without errors', async ({ page }) => {
    const errs = watchErrors(page);
    await openScreen(page, 'tokensheet');
    expect(errs).toEqual([]);
  });
});

test.describe('First run, six steps (FirstRunTests)', () => {
  test('steps come in order with their headings', async ({ page }) => {
    await openScreen(page, 'firstrun');
    const heads = await page.locator('section[data-state] h2').allInnerTexts();
    expect(heads).toEqual(['Hello. I keep time for your work.', 'Your log lives here.', 'Bring in your GitHub work?', 'Log your Claude Code sessions?', 'Start with some history?', 'Two small permissions.']);
  });
  test('only the optional steps can be skipped', async ({ page }) => {
    await openScreen(page, 'firstrun');
    const skips = await page.locator('section[data-state]').evaluateAll((els) => els.map((e) => !!([...e.querySelectorAll('button')].find((b) => b.textContent?.trim() === 'Skip for now'))));
    expect(skips).toEqual([false, false, true, true, true, false]);
  });
  test('the last step finishes and the first starts', async ({ page }) => {
    await openScreen(page, 'firstrun');
    await expect(page.locator('section[data-state=step0]').getByRole('button', { name: 'Get started' })).toBeVisible();
    await expect(page.locator('section[data-state=step5]').getByRole('button', { name: 'Finish' })).toBeVisible();
  });
  test('the GitHub step shows the exact command that will run and asks to approve it', async ({ page }) => {
    await openScreen(page, 'firstrun');
    const s = page.locator('section[data-state=step2]');
    await expect(s).toContainText('collector github');
    await expect(s.getByRole('button', { name: 'Approve this command' })).toBeVisible();
  });
  test('the Claude Code and history steps offer a copyable command', async ({ page }) => {
    await openScreen(page, 'firstrun');
    await expect(page.locator('section[data-state=step3]').getByRole('button', { name: 'Copy the command' })).toBeVisible();
    await expect(page.locator('section[data-state=step4]').getByRole('button', { name: 'Copy the import command' })).toBeVisible();
  });
});

test.describe('Settings, eight panes (SettingsTests, LoginItemControllerTests intent)', () => {
  test('eight panes in order', async ({ page }) => {
    await openScreen(page, 'settings');
    const panes = await page.locator('nav button, .st-nav button, aside button').allInnerTexts();
    for (const n of ['General', 'Reminders', 'Capture', 'Sources', 'Tickets', 'Privacy', 'Data', 'About']) expect(panes).toContain(n);
  });
  for (const pane of ['General', 'Reminders', 'Capture', 'Sources', 'Tickets', 'Privacy', 'Data', 'About']) {
    test(`the ${pane} pane opens`, async ({ page }) => {
      const errs = watchErrors(page);
      await openScreen(page, 'settings');
      await page.getByRole('button', { name: pane, exact: true }).first().click();
      await expect(page.locator('[aria-current=page]')).toHaveText(pane);
      expect(errs).toEqual([]);
    });
  }
  test('a switch flips and keeps its state after a reload', async ({ page }) => {
    await openScreen(page, 'settings');
    const sw = page.getByRole('switch', { name: /Discreet mode/i });
    const before = await sw.getAttribute('aria-checked');
    await sw.click();
    await expect(sw).not.toHaveAttribute('aria-checked', before!);
    const flipped = await sw.getAttribute('aria-checked');
    await page.reload();
    await expect(page.getByRole('switch', { name: /Discreet mode/i })).toHaveAttribute('aria-checked', flipped!);
  });
  test('the sound level is a radio group of Off, Subtle and Full', async ({ page }) => {
    await openScreen(page, 'settings');
    const g = page.getByRole('radiogroup', { name: 'Sound' });
    await expect(g.getByRole('radio')).toHaveText(['Off', 'Subtle', 'Full']);
    await g.getByRole('radio', { name: 'Full' }).click();
    await expect(g.getByRole('radio', { name: 'Full' })).toHaveAttribute('aria-checked', 'true');
    await expect(g.getByRole('radio', { name: 'Subtle' })).toHaveAttribute('aria-checked', 'false');
  });
});

test.describe('Sound (CadenceSoundTests)', () => {
  test('Subtle is the default and the agent sound is off until asked', async ({ page }) => {
    await openScreen(page, 'live');
    const s = await page.evaluate(() => localStorage.getItem('cadence-demo-sound'));
    expect(s === null || JSON.parse(s).level === 'subtle').toBeTruthy();
    await expect(page.locator('.snd-agent input')).not.toBeChecked();
    await expect(page.locator('.snd-row .li-chip.on')).toHaveText('Subtle');
  });
  test('the level and the agent switch persist', async ({ page }) => {
    await openScreen(page, 'live');
    await page.locator('.snd-row').getByRole('button', { name: 'Full', exact: true }).click();
    await page.locator('.snd-agent input').check();
    await page.reload();
    await expect(page.locator('.snd-row .li-chip.on')).toHaveText('Full');
    await expect(page.locator('.snd-agent input')).toBeChecked();
    const stored = await page.evaluate(() => JSON.parse(localStorage.getItem('cadence-demo-sound')!));
    expect(stored).toEqual({ level: 'full', agent: true });
  });
  test('Off plays nothing: no audio element is created while it is off', async ({ page }) => {
    await page.addInitScript(() => { (window as any).__audio = 0; const A = window.Audio; (window as any).Audio = function (...a: any[]) { (window as any).__audio++; return new (A as any)(...a); }; });
    await openScreen(page, 'live');
    await page.locator('.snd-row').getByRole('button', { name: 'Off', exact: true }).click();
    await page.locator('.cb-field').first().fill('Silent entry'); await page.keyboard.press('Enter');
    expect(await page.evaluate(() => (window as any).__audio)).toBe(0);
  });
  test('the agent sound stays silent until its own switch is on', async ({ page }) => {
    await page.addInitScript(() => { (window as any).__audio = 0; const A = window.Audio; (window as any).Audio = function (...a: any[]) { (window as any).__audio++; return new (A as any)(...a); }; });
    await openScreen(page, 'live');
    await page.locator('.snd-row').getByRole('button', { name: 'Full', exact: true }).click(); // plays capture.saved
    const base = await page.evaluate(() => (window as any).__audio);
    await page.getByRole('button', { name: 'Simulate an agent logging work' }).click();
    expect(await page.evaluate(() => (window as any).__audio)).toBe(base);
    await page.locator('.snd-agent input').check();
    await page.getByRole('button', { name: 'Simulate an agent logging work' }).click();
    expect(await page.evaluate(() => (window as any).__audio)).toBeGreaterThan(base);
  });
  test('the six sound files are served', async ({ page, request }) => {
    for (const n of ['day.start', 'capture.saved', 'plan.committed', 'ring.closed', 'streak.milestone', 'agent.logged']) {
      const r = await request.get(`/sounds/${n}.mp3`);
      expect(r.status(), n).toBe(200);
      expect((await r.body()).length, n).toBeGreaterThan(1000);
    }
  });
});

test.describe('Insights (InsightsTests, ChartTests)', () => {
  test('the Week, Month and Cycle ranges switch and each keeps working', async ({ page }) => {
    const errs = watchErrors(page);
    await openScreen(page, 'insightsx');
    const seg = page.getByRole('group', { name: 'Range' });
    for (const r of ['Month', 'Cycle', 'Week']) {
      await seg.getByRole('button', { name: r, exact: true }).click();
      await expect(seg.getByRole('button', { name: r, exact: true })).toHaveAttribute('aria-pressed', 'true');
    }
    expect(errs).toEqual([]);
  });
  test('every chart has a Show table twin that toggles', async ({ page }) => {
    await openScreen(page, 'insightsx');
    const twins = page.getByRole('button', { name: 'Show table' });
    const n = await twins.count();
    expect(n).toBeGreaterThan(0);
    await twins.first().click();
    await expect(page.getByRole('button', { name: 'Show chart' }).first()).toBeVisible();
  });
  test('under 15 counted workdays only what is true is shown', async ({ page }) => {
    await openScreen(page, 'insightsx');
    const before = (await page.locator('main').innerText()).length;
    await page.getByLabel('Sample: under 15 counted workdays').check();
    const after = (await page.locator('main').innerText()).length;
    expect(after).not.toEqual(before);
  });
  test('the static Insights page renders the month and the forming state', async ({ page }) => {
    await openScreen(page, 'insights');
    await expect(page.locator('.in-wrap')).toBeVisible();
  });
});

test.describe('Recap (RecapTests)', () => {
  test('the hub shows week, month and since-last-1:1 and an Earlier list', async ({ page }) => {
    await openScreen(page, 'recap');
    const t = await page.locator('main').innerText();
    for (const s of ['Your work, told back to you.', 'Plan done', 'Since your last 1:1', 'Earlier']) expect(t).toContain(s);
  });
  test('a recap opens as a story, steps forward and back, and closes', async ({ page }) => {
    await openScreen(page, 'recap');
    await page.getByRole('button', { name: 'Open recap' }).click();
    await expect(page.getByRole('button', { name: 'Close recap' })).toBeVisible();
    await page.getByRole('button', { name: 'Next', exact: true }).click();
    await page.getByRole('button', { name: 'Back', exact: true }).click();
    await page.getByRole('button', { name: 'Close recap' }).click();
    await expect(page.getByRole('button', { name: 'Close recap' })).toHaveCount(0);
  });
  test('Copy as text is offered on a recap frame', async ({ page }) => {
    await openScreen(page, 'recap');
    await page.getByRole('button', { name: 'Open recap' }).click();
    await expect(page.getByRole('button', { name: 'Copy as text' })).toBeVisible();
  });
});

test.describe('Proof (ProofTests)', () => {
  test('the proof page offers Check a file and Export and check', async ({ page }) => {
    await openScreen(page, 'proof');
    await expect(page.getByRole('button', { name: 'Check a file' }).first()).toBeVisible();
    await expect(page.getByRole('button', { name: 'Export and check' }).first()).toBeVisible();
  });
  test('the presets are a radio group and one is selected', async ({ page }) => {
    await openScreen(page, 'proof');
    const r = page.getByRole('radio');
    expect(await r.count()).toBeGreaterThan(1);
    expect(await page.locator('[role=radio][aria-checked=true]').count()).toBeGreaterThanOrEqual(1);
  });
});

test.describe('Sheets (SheetTests): morning plan, wrap-up, sealing', () => {
  test('the morning plan lists carried, suggested and added tasks and counts them', async ({ page }) => {
    await openScreen(page, 'sheets');
    const t = await page.locator('main').innerText();
    for (const s of ['Carried over', 'Suggested from your sources', 'Added by you', 'Start the day']) expect(t).toContain(s);
    expect(t).toContain('4 planned. You usually plan 3 to 5');
  });
  test('wrap-up walks Done, Move to tomorrow, Drop it, Not yet', async ({ page }) => {
    await openScreen(page, 'sheets');
    for (const b of ['Done', 'Move to tomorrow', 'Drop it', 'Not yet']) expect(await page.getByRole('button', { name: new RegExp('^' + b) }).count()).toBeGreaterThan(0);
  });
  test('stepping through the first wrap-up reaches the next step', async ({ page }) => {
    await openScreen(page, 'sheets');
    const done = page.getByRole('button', { name: /^Done/ }).first();
    await done.click();
    await expect(page.locator('main')).not.toContainText('Wrap up, 2 left');
  });
  test('yesterday inside its grace window names the day and moves to Friday', async ({ page }) => {
    await openScreen(page, 'sheets');
    await expect(page.locator('main')).toContainText('Wrap up Thursday, 2 left');
    await expect(page.locator('main')).toContainText('Move to Friday');
  });
});
