// Mac intents: AppStateTests (tick, undo, add task, seal), TodayTests, DayStateTests, SheetTests (wrap-up and seal sheet).
import { test, expect } from '@playwright/test';
import { openScreen, watchErrors } from './helpers';

test.describe('Today, live plan', () => {
  test('the seeded plan counts settled tasks over planned', async ({ page }) => {
    const errs = watchErrors(page);
    await openScreen(page, 'live');
    const plan = page.locator('.td-card.plan');
    await expect(plan.locator('.td-num')).toHaveText('2 of 5');
    await expect(page.locator('.td-words p')).toHaveText('2 of 5 planned tasks done, 3 still open.');
    await expect(plan.locator('.td-task')).toHaveCount(5);
    expect(errs).toEqual([]);
  });

  test('a tick reads as done at once and undo restores it (AppState: tick and undo)', async ({ page }) => {
    await openScreen(page, 'live');
    const plan = page.locator('.td-card.plan');
    await expect(plan.getByRole('button', { name: 'Undo' })).toHaveCount(0);
    await plan.locator('.td-task', { hasText: 'Update the on-call runbook' }).locator('.td-tickbtn').click();
    await expect(plan.locator('.td-num')).toHaveText('3 of 5');
    await expect(plan.locator('.td-task', { hasText: 'Update the on-call runbook' }).locator('.tt')).toHaveClass(/struck/);
    await plan.getByRole('button', { name: 'Undo', exact: true }).click();
    await expect(plan.locator('.td-num')).toHaveText('2 of 5');
  });

  test('a second tick is written on top of the first and each can be undone in turn', async ({ page }) => {
    await openScreen(page, 'live');
    const plan = page.locator('.td-card.plan');
    await plan.locator('.td-task', { hasText: 'Update the on-call runbook' }).locator('.td-tickbtn').click();
    await plan.locator('.td-task', { hasText: 'Prepare design review notes' }).locator('.td-tickbtn').click();
    await expect(plan.locator('.td-num')).toHaveText('4 of 5');
    await plan.getByRole('button', { name: 'Undo', exact: true }).click();
    await expect(plan.locator('.td-num')).toHaveText('3 of 5');
    await plan.getByRole('button', { name: 'Undo', exact: true }).click();
    await expect(plan.locator('.td-num')).toHaveText('2 of 5');
  });

  test('ticking a done task opens it again and clears a slip note', async ({ page }) => {
    await openScreen(page, 'live');
    const plan = page.locator('.td-card.plan');
    const slipped = plan.locator('.td-task', { hasText: 'Draft webhook replay prototype' });
    await expect(slipped.locator('.note')).toHaveText('Reprioritised');
    await slipped.locator('.td-tickbtn').click();
    await expect(slipped.locator('.note')).toHaveCount(0);
    await slipped.locator('.td-tickbtn').click();
    await expect(slipped.locator('.tt')).not.toHaveClass(/struck/);
  });

  test('the morning commit adds a task at the end of the plan', async ({ page }) => {
    await openScreen(page, 'live');
    const plan = page.locator('.td-card.plan');
    await plan.getByPlaceholder('Add to the plan').fill('Write the migration notes');
    await page.keyboard.press('Enter');
    await expect(plan.locator('.td-task')).toHaveCount(6);
    await expect(plan.locator('.td-task').last()).toContainText('Write the migration notes');
    await expect(plan.locator('.td-num')).toHaveText('2 of 6');
  });

  test('finishing every task changes the headline and the plan sentence', async ({ page }) => {
    await openScreen(page, 'live');
    const plan = page.locator('.td-card.plan');
    for (const t of ['Draft webhook replay prototype', 'Update the on-call runbook', 'Prepare design review notes']) {
      await plan.locator('.td-task', { hasText: t }).locator('.td-tickbtn').click();
    }
    await expect(page.locator('.td-words h2')).toHaveText('Plan cleared. Nothing left open.');
    await expect(plan.locator('.td-sent')).toHaveText("You've finished");
  });
});

test.describe('Wrap up and seal (SheetTests)', () => {
  test('the wrap-up sheet names what is still open and carries it over', async ({ page }) => {
    await openScreen(page, 'live');
    await page.getByRole('button', { name: 'Wrap up' }).first().click();
    const sheet = page.locator('.td-sheet');
    await expect(sheet.locator('h3')).toHaveText('3 tasks still open.');
    await expect(sheet.locator('.td-task')).toHaveCount(3);
    await expect(sheet.locator('.note').first()).toHaveText('carries over');
  });

  test('Not yet closes the sheet and seals nothing', async ({ page }) => {
    await openScreen(page, 'live');
    await page.getByRole('button', { name: 'Wrap up' }).first().click();
    await page.getByRole('button', { name: 'Not yet' }).click();
    await expect(page.locator('.td-sheet')).toHaveCount(0);
    await expect(page.locator('.td-words h2')).toHaveText('Right in your rhythm.');
  });

  test('sealing the day shows the sealed state, hides Wrap up and still allows undo', async ({ page }) => {
    await openScreen(page, 'live');
    await page.getByRole('button', { name: 'Wrap up' }).first().click();
    await page.getByRole('button', { name: 'Seal the day' }).click();
    const plan = page.locator('.td-card.plan');
    await expect(page.locator('.td-words h2')).toHaveText('Day sealed. Well held.');
    await expect(plan.locator('.td-sent')).toHaveText('You sealed this day');
    await expect(plan.getByRole('button', { name: 'Wrap up' })).toHaveCount(0);
    await plan.getByRole('button', { name: 'Undo', exact: true }).click();
    await expect(page.locator('.td-words h2')).toHaveText('Right in your rhythm.');
  });

  test('a day with nothing open says so in the sheet', async ({ page }) => {
    await openScreen(page, 'live');
    const plan = page.locator('.td-card.plan');
    for (const t of ['Draft webhook replay prototype', 'Update the on-call runbook', 'Prepare design review notes']) {
      await plan.locator('.td-task', { hasText: t }).locator('.td-tickbtn').click();
    }
    await page.getByRole('button', { name: 'Wrap up' }).first().click();
    await expect(page.locator('.td-sheet h3')).toHaveText('Everything planned got done.');
  });
});

test.describe('Today, derived values (DayStateTests)', () => {
  test('delivery counts only accepted or logged entries from today', async ({ page }) => {
    await openScreen(page, 'live');
    await expect(page.locator('.td-card.m.delivery .td-num')).toContainText('1');
    await page.locator('.td-card.log').getByPlaceholder('Merged ACME-4821 retry fix').fill('Shipped the retry budget');
    await page.keyboard.press('Enter');
    await expect(page.locator('.td-card.m.delivery .td-num')).toContainText('2');
    await expect(page.locator('.td-card.found')).toContainText('Shipped the retry budget');
  });

  test('a day with no entries invents no values', async ({ page }) => {
    await openScreen(page, 'live');
    // dismiss the only logged-today row through the log detail pane
    await page.locator('.li-row', { hasText: 'Started the ACME webhook replay plan' }).click();
    await page.getByRole('button', { name: 'Delete' }).click();
    await expect(page.locator('.td-card.found')).toContainText('Nothing yet. Log something below.');
    await expect(page.locator('.td-card.m.delivery .td-num')).toContainText('0');
  });
});

test.describe('Today, all 23 day states (TodayTests, DayStateTests)', () => {
  test('23 states render at full width and none of them throws', async ({ page }) => {
    const errs = watchErrors(page);
    await openScreen(page, 'today-states');
    await expect(page.locator('section[data-state]')).toHaveCount(23);
    for (const s of await page.locator('section[data-state] h2').allInnerTexts()) expect(s.trim().length).toBeGreaterThan(0);
    expect(errs).toEqual([]);
  });
  test('the compact and 680 variants render the same 23 states', async ({ page }) => {
    await openScreen(page, 'today-compact');
    await expect(page.locator('[data-state]')).toHaveCount(69);
  });
});
