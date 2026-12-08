// Mac intents: CaptureTests, LogLineTests, LogTests, InboxTests, AppStateTests (log lines, inbox decisions).
import { test, expect } from '@playwright/test';
import { openScreen, watchErrors } from './helpers';

const bar = (p: import('@playwright/test').Page) => p.locator('.cb').first();

test.describe('Capture bar (CaptureTests, LogLineTests)', () => {
  test('time, duration, tag and ticket each become a chip as you type', async ({ page }) => {
    await openScreen(page, 'live');
    await bar(page).locator('.cb-field').fill('Merged ACME-4821 retry fix @14:30 ~45m #payments');
    const chips = bar(page).locator('.cb-chip');
    await expect(chips).toHaveCount(4);
    await expect(bar(page).locator('.cb-chip', { hasText: '14:30' })).toBeVisible();
    await expect(bar(page).locator('.cb-chip', { hasText: '45m' })).toBeVisible();
    await expect(bar(page).locator('.cb-chip', { hasText: '#payments' })).toBeVisible();
    await expect(bar(page).locator('.cb-chip', { hasText: 'ACME-4821 assigned' })).toBeVisible();
  });

  test('a review count becomes a count chip', async ({ page }) => {
    await openScreen(page, 'live');
    await bar(page).locator('.cb-field').fill('Reviewed 3 PRs for the payments team');
    await expect(bar(page).locator('.cb-chip', { hasText: '3 PRs' })).toBeVisible();
  });

  test('plain words make no chips', async ({ page }) => {
    await openScreen(page, 'live');
    await bar(page).locator('.cb-field').fill('Talked through the rollout');
    await expect(bar(page).locator('.cb-chip')).toHaveCount(0);
  });

  test('an empty line asks for a few words and saves nothing', async ({ page }) => {
    await openScreen(page, 'live');
    const before = await page.locator('.td-found').count();
    await bar(page).locator('.cb-field').press('Enter');
    await expect(bar(page).locator('.cb-msg.warn')).toHaveText('Write a few words first, and I will work out the rest.');
    await expect(page.locator('.td-found')).toHaveCount(before);
  });

  test('the warning goes away as soon as you type again', async ({ page }) => {
    await openScreen(page, 'live');
    await bar(page).locator('.cb-field').press('Enter');
    await expect(bar(page).locator('.cb-msg.warn')).toBeVisible();
    await bar(page).locator('.cb-field').fill('x');
    await expect(bar(page).locator('.cb-msg.warn')).toHaveCount(0);
  });

  test('Return saves the line, clears the field and shows it in Today and the Log', async ({ page }) => {
    await openScreen(page, 'live');
    await bar(page).locator('.cb-field').fill('Fixed the flaky ledger test');
    await bar(page).locator('.cb-field').press('Enter');
    await expect(bar(page).locator('.cb-field')).toHaveValue('');
    await expect(bar(page).locator('.cb-msg')).toContainText('Saved to the log at');
    await expect(page.locator('.td-card.found')).toContainText('Fixed the flaky ledger test');
    await expect(page.locator('.li-row', { hasText: 'Fixed the flaky ledger test' })).toBeVisible();
  });

  test('the kind follows the words (review, delivery, ownership, leadership)', async ({ page }) => {
    await openScreen(page, 'live');
    const cases: [string, string][] = [['Reviewed the queue PR', 'review'], ['Shipped the release', 'delivery'], ['Handled the on call alert', 'ownership'], ['Coached a new joiner', 'leadership']];
    for (const [line] of cases) { await bar(page).locator('.cb-field').fill(line); await bar(page).locator('.cb-field').press('Enter'); }
    const rows = page.locator('.li-row');
    for (const [line, fam] of cases) {
      const row = rows.filter({ hasText: line });
      await row.click();
      await expect(page.locator('.li-dh span')).toHaveText(fam[0].toUpperCase() + fam.slice(1));
    }
  });

  test('a saved line carries origin self', async ({ page }) => {
    await openScreen(page, 'live');
    await bar(page).locator('.cb-field').fill('Wrote the incident note');
    await bar(page).locator('.cb-field').press('Enter');
    await expect(page.locator('.li-row', { hasText: 'Wrote the incident note' }).locator('.org')).toHaveText('self');
  });
});

test.describe('Capture bar, static states', () => {
  test('four states render: empty, parsed, duplicate, nothing', async ({ page }) => {
    const errs = watchErrors(page);
    await openScreen(page, 'capture');
    await expect(page.locator('section[data-state]')).toHaveCount(4);
    expect(errs).toEqual([]);
  });
});

test.describe('Log (LogTests)', () => {
  test('rows are grouped by day, newest day first', async ({ page }) => {
    await openScreen(page, 'live');
    const days = await page.locator('.li-day').allInnerTexts();
    expect(days).toEqual(['Today', 'Thu 29 Oct', 'Wed 28 Oct']);
  });

  test('a kind chip narrows the list and All brings everything back', async ({ page }) => {
    await openScreen(page, 'live');
    const all = await page.locator('.li-row').count();
    await page.locator('.li-chips').getByRole('button', { name: 'Review', exact: true }).click();
    const rev = await page.locator('.li-row').count();
    expect(rev).toBeGreaterThan(0); expect(rev).toBeLessThan(all);
    for (const t of await page.locator('.li-row .tt').allInnerTexts()) expect(t).toMatch(/Review|Reviewed/);
    await page.locator('.li-chips').getByRole('button', { name: 'All', exact: true }).click();
    await expect(page.locator('.li-row')).toHaveCount(all);
  });

  test('origin chips filter and toggle off on a second press', async ({ page }) => {
    await openScreen(page, 'live');
    const all = await page.locator('.li-row').count();
    await page.locator('.li-chips').getByRole('button', { name: 'Collected', exact: true }).click();
    await expect(page.locator('.li-row .org')).toHaveText(Array(4).fill('collected'));
    await page.locator('.li-chips').getByRole('button', { name: 'Collected', exact: true }).click();
    await expect(page.locator('.li-row')).toHaveCount(all);
  });

  test('search narrows by title, nothing matches says so, clearing brings everything back', async ({ page }) => {
    await openScreen(page, 'live');
    const all = await page.locator('.li-row').count();
    const search = page.getByPlaceholder('Search titles, tickets, notes');
    await search.fill('dead letter');
    await expect(page.locator('.li-row')).toHaveCount(1);
    await search.fill('zzzz-no-such-entry');
    await expect(page.locator('.li-h').first()).toHaveText('Nothing matches.');
    await search.fill('');
    await expect(page.locator('.li-row')).toHaveCount(all);
    await expect(page.locator('.li-h').first()).toHaveText('Everything, in order.');
  });

  test('search finds a ticket key in a title', async ({ page }) => {
    await openScreen(page, 'live');
    await page.getByPlaceholder('Search titles, tickets, notes').fill('ACME-482913');
    await expect(page.locator('.li-row')).toHaveCount(1);
  });

  test('opening an entry shows its kind, its fixed origin and the edit rule', async ({ page }) => {
    await openScreen(page, 'live');
    await page.locator('.li-row', { hasText: 'Reviewed dead letter script' }).click();
    const d = page.locator('.li-detail');
    await expect(d.locator('h3')).toHaveText('Reviewed dead letter script');
    await expect(d.locator('.origin')).toHaveText('Origin is set once and never changes: collected.');
    await expect(d.locator('.foot')).toHaveText('Edits add a version. Nothing is overwritten.');
  });

  test('editing a title keeps the origin and the day', async ({ page }) => {
    await openScreen(page, 'live');
    await page.locator('.li-row', { hasText: 'Reviewed dead letter script' }).click();
    await page.getByRole('button', { name: 'Edit title' }).click();
    await page.locator('.li-edit').fill('Reviewed the dead letter replay script');
    await page.locator('.li-edit').press('Enter');
    const row = page.locator('.li-row', { hasText: 'Reviewed the dead letter replay script' });
    await expect(row).toHaveCount(1);
    await expect(row.locator('.org')).toHaveText('collected');
  });

  test('an empty title is refused and the old title stays', async ({ page }) => {
    await openScreen(page, 'live');
    await page.locator('.li-row', { hasText: 'Reviewed dead letter script' }).click();
    await page.getByRole('button', { name: 'Edit title' }).click();
    await page.locator('.li-edit').fill('   ');
    await page.locator('.li-edit').press('Enter');
    await expect(page.locator('.li-row', { hasText: 'Reviewed dead letter script' })).toHaveCount(1);
  });

  test('the closed detail returns to the select prompt', async ({ page }) => {
    await openScreen(page, 'live');
    await expect(page.locator('.li-detail .origin')).toHaveText('Select an entry to see it here.');
    await page.locator('.li-row').first().click();
    await page.getByRole('button', { name: 'Close' }).click();
    await expect(page.locator('.li-detail .origin')).toHaveText('Select an entry to see it here.');
  });

  test('the late tag shows on an entry made after wrap-up', async ({ page }) => {
    await openScreen(page, 'live');
    await expect(page.locator('.li-row', { hasText: 'Handled the ACME backup alert' }).locator('.late')).toHaveText('After wrap-up');
  });
});

test.describe('Inbox (InboxTests)', () => {
  test('three proposals wait, each says why it is here', async ({ page }) => {
    await openScreen(page, 'live');
    await expect(page.locator('.li-inbox .li-h')).toHaveText('3 entries waiting for you.');
    await expect(page.locator('.li-card small').nth(0)).toContainText('From your dictation');
    await expect(page.locator('.li-card small').nth(1)).toContainText('Proposed by an agent');
    await expect(page.locator('.li-card small').nth(2)).toContainText('From the October backfill');
  });

  test('proposed entries count for nothing until accepted', async ({ page }) => {
    await openScreen(page, 'live');
    await expect(page.locator('.li-row', { hasText: 'Raised the ACME retry default' })).toHaveCount(0);
    await expect(page.locator('.td-card.m.delivery .td-num')).toContainText('1');
  });

  test('accept moves the entry into the log and keeps its origin', async ({ page }) => {
    await openScreen(page, 'live');
    await page.locator('.li-card', { hasText: 'Refactored the ACME ledger append path' }).getByRole('button', { name: 'Accept' }).click();
    await expect(page.locator('.li-inbox .li-h')).toHaveText('2 entries waiting for you.');
    await expect(page.locator('.li-row', { hasText: 'Refactored the ACME ledger append path' }).locator('.org')).toHaveText('agent');
  });

  test('dismiss removes the proposal and writes nothing to the log', async ({ page }) => {
    await openScreen(page, 'live');
    const logRows = await page.locator('.li-row').count();
    await page.locator('.li-card', { hasText: 'Reviewed three ACME webhook PRs' }).getByRole('button', { name: 'Dismiss' }).click();
    await expect(page.locator('.li-inbox .li-h')).toHaveText('2 entries waiting for you.');
    await expect(page.locator('.li-row')).toHaveCount(logRows);
  });

  test('accept all takes every proposal and shows the empty state', async ({ page }) => {
    await openScreen(page, 'live');
    await page.getByRole('button', { name: 'Accept all' }).click();
    await expect(page.locator('.li-inbox .li-h')).toHaveText('All clear.');
    await expect(page.locator('.li-empty b')).toHaveText('Nothing to review.');
    await expect(page.getByRole('button', { name: 'Accept all' })).toHaveCount(0);
  });

  test('editing a proposal keeps its origin and status until accepted', async ({ page }) => {
    await openScreen(page, 'live');
    const card = page.locator('.li-card').first();
    await card.getByRole('button', { name: 'Edit' }).click();
    await card.locator('.li-edit').fill('Raised the ACME retry default to five');
    await card.getByRole('button', { name: 'Done' }).click();
    await expect(page.locator('.li-card', { hasText: 'Raised the ACME retry default to five' }).locator('.org')).toHaveText('self');
    await expect(page.locator('.li-inbox .li-h')).toHaveText('3 entries waiting for you.');
  });

  test('undo last brings back a dismissed proposal', async ({ page }) => {
    await openScreen(page, 'live');
    await page.locator('.li-card').first().getByRole('button', { name: 'Dismiss' }).click();
    await expect(page.locator('.li-inbox .li-h')).toHaveText('2 entries waiting for you.');
    await page.getByRole('button', { name: 'Undo last' }).click();
    await expect(page.locator('.li-inbox .li-h')).toHaveText('3 entries waiting for you.');
  });

  test('reset demo data restores the seed', async ({ page }) => {
    await openScreen(page, 'live');
    await page.getByRole('button', { name: 'Accept all' }).click();
    await page.getByRole('button', { name: 'Reset demo data' }).click();
    await expect(page.locator('.li-inbox .li-h')).toHaveText('3 entries waiting for you.');
  });

  test('the proposal note says proposals count for nothing and origin never changes', async ({ page }) => {
    await openScreen(page, 'live');
    await expect(page.locator('.li-note').first()).toContainText('count for nothing until you accept them');
  });
});

test.describe('Store persistence across reload (AppStateTests, StoreLocationTests intent)', () => {
  test('what you logged and ticked is still there after a reload', async ({ page }) => {
    await openScreen(page, 'live');
    await page.locator('.td-card.plan .td-task', { hasText: 'Update the on-call runbook' }).locator('.td-tickbtn').click();
    await bar(page).locator('.cb-field').fill('Reload probe entry');
    await bar(page).locator('.cb-field').press('Enter');
    await page.reload();
    await expect(page.locator('.td-card.plan .td-num')).toHaveText('3 of 5');
    await expect(page.locator('.li-row', { hasText: 'Reload probe entry' })).toBeVisible();
  });

  test('an unreadable stored state falls back to the seed instead of crashing', async ({ page }) => {
    const errs = watchErrors(page);
    await page.addInitScript(() => localStorage.setItem('cadence-demo-v1', '{not json'));
    await openScreen(page, 'live');
    await expect(page.locator('.td-card.plan .td-num')).toHaveText('2 of 5');
    expect(errs).toEqual([]);
  });
});
