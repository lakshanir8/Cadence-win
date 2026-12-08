// Mac intents: PanelTests (rows, actions, keyboard, pause, day off, sealed read-only), KeyboardMapTests, SoakTests (repeated use).
import { test, expect, type Page } from '@playwright/test';
import { openScreen, watchErrors } from './helpers';

const panel = (p: Page) => p.getByTestId('live-panel');

test.describe('Menu-bar panel (PanelTests)', () => {
  test('headline, line and the plan count follow the day', async ({ page }) => {
    const errs = watchErrors(page);
    await openScreen(page, 'panel');
    await expect(panel(page).locator('.p-headline')).toHaveText('Good, keep going.');
    await expect(panel(page).locator('.p-line')).toHaveText('1 items logged today.');
    await expect(panel(page).locator('.p-head .count')).toContainText('2 of 5');
    expect(errs).toEqual([]);
  });

  test('plan rows keep plan order', async ({ page }) => {
    await openScreen(page, 'panel');
    const titles = await panel(page).locator('.p-row .title').allInnerTexts();
    expect(titles).toEqual(['Ship retry budget for capture path', 'Review settlement batching RFC', 'Draft webhook replay prototype', 'Update the on-call runbook', 'Prepare design review notes']);
  });

  test('at most six rows, then "n more in Today"', async ({ page }) => {
    await openScreen(page, 'panel');
    const add = async (t: string) => { await page.goto('/?screen=live'); await page.getByPlaceholder('Add to the plan').fill(t); await page.keyboard.press('Enter'); };
    await add('Sixth task'); await add('Seventh task'); await add('Eighth task');
    await page.goto('/?screen=panel');
    await expect(panel(page).locator('.p-row')).toHaveCount(6);
    await expect(panel(page).locator('.p-more')).toHaveText('2 more in Today');
  });

  test('no "more" row at six or fewer', async ({ page }) => {
    await openScreen(page, 'panel');
    await expect(panel(page).locator('.p-more')).toHaveCount(0);
  });

  test('a click ticks the row and offers Undo, Undo restores', async ({ page }) => {
    await openScreen(page, 'panel');
    await panel(page).locator('.p-row', { hasText: 'Update the on-call runbook' }).click();
    await expect(panel(page).locator('.p-head .count')).toContainText('3 of 5');
    await expect(panel(page).locator('.p-row.done')).toHaveCount(3);
    await panel(page).getByRole('button', { name: 'Undo' }).click();
    await expect(panel(page).locator('.p-head .count')).toContainText('2 of 5');
  });

  test('the action button names what is open and seals on click', async ({ page }) => {
    await openScreen(page, 'panel');
    await expect(panel(page).locator('.p-action span').first()).toHaveText('Wrap up, 3 open');
    await panel(page).locator('.p-action').click();
    await expect(panel(page).locator('.p-headline')).toHaveText('Plan settled, day closed.');
    await expect(panel(page).locator('.p-head span').first()).toHaveText('PLAN, SEALED');
  });

  test('a sealed plan is read-only', async ({ page }) => {
    await openScreen(page, 'panel');
    await panel(page).locator('.p-action').click();
    await panel(page).locator('.p-row', { hasText: 'Update the on-call runbook' }).click();
    await expect(panel(page).locator('.p-head .count')).toContainText('2 of 5');
    await expect(panel(page).locator('.p-action span').first()).toHaveText("See last week's recap");
  });

  test('when everything is ticked the action reads Seal the day', async ({ page }) => {
    await openScreen(page, 'panel');
    for (const t of ['Draft webhook replay prototype', 'Update the on-call runbook', 'Prepare design review notes']) await panel(page).locator('.p-row', { hasText: t }).click();
    await expect(panel(page).locator('.p-headline')).toHaveText('Everything is ticked.');
    await expect(panel(page).locator('.p-action span').first()).toHaveText('Seal the day');
  });

  test('the log field saves a line on Return and counts it', async ({ page }) => {
    await openScreen(page, 'panel');
    await panel(page).getByPlaceholder('Log something').fill('Panel entry');
    await page.keyboard.press('Enter');
    await expect(panel(page).locator('.p-line')).toHaveText('2 items logged today.');
    await expect(panel(page).getByPlaceholder('Log something')).toHaveValue('');
  });

  test('pause turns the log field off and shows the note, Resume brings it back', async ({ page }) => {
    await openScreen(page, 'panel');
    await panel(page).getByRole('button', { name: 'Pause' }).click();
    await expect(panel(page).locator('.p-note')).toContainText('Capture paused.');
    await expect(panel(page).getByPlaceholder('Log something')).toBeDisabled();
    await panel(page).locator('.p-note').getByRole('button', { name: 'Resume' }).click();
    await expect(panel(page).getByPlaceholder('Log something')).toBeEnabled();
  });

  test('day off hides the plan and offers Working after all', async ({ page }) => {
    await openScreen(page, 'panel');
    await panel(page).getByRole('button', { name: 'Day off' }).click();
    await expect(panel(page).locator('.p-headline')).toHaveText('You are on leave.');
    await expect(panel(page).locator('.p-row')).toHaveCount(0);
    await expect(panel(page).locator('.p-action')).toHaveCount(0);
    await panel(page).getByRole('button', { name: 'Working after all' }).click();
    await expect(panel(page).locator('.p-row')).toHaveCount(5);
  });
});

test.describe('Panel keyboard (KeyboardMapTests intent)', () => {
  test('Down selects a row, Space ticks it, Up returns to the log field', async ({ page }) => {
    await openScreen(page, 'panel');
    await panel(page).getByPlaceholder('Log something').focus();
    for (let i = 0; i < 4; i++) await page.keyboard.press('ArrowDown'); // rows 0..3, the fourth is the runbook
    await expect(panel(page).locator('[data-sel="true"]')).toContainText('Update the on-call runbook');
    await page.keyboard.press(' ');
    await expect(panel(page).locator('.p-head .count')).toContainText('3 of 5');
    for (let i = 0; i < 4; i++) await page.keyboard.press('ArrowUp');
    await expect(panel(page).getByPlaceholder('Log something')).toBeFocused();
  });

  test('typing while a row is selected goes to the log field', async ({ page }) => {
    await openScreen(page, 'panel');
    await panel(page).getByPlaceholder('Log something').focus();
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('h');
    await expect(panel(page).getByPlaceholder('Log something')).toBeFocused();
  });

  test('Ctrl+Enter wraps up and seals', async ({ page }) => {
    await openScreen(page, 'panel');
    await page.keyboard.press('Control+Enter');
    await expect(panel(page).locator('.p-headline')).toHaveText('Plan settled, day closed.');
  });
});

test.describe('Panel, static states', () => {
  test('twelve panel states render', async ({ page }) => {
    await openScreen(page, 'panel');
    await expect(page.locator('section[data-state]')).toHaveCount(12);
  });
});

test.describe('Repeated use (SoakTests intent)', () => {
  test('fifty ticks and unticks and twenty logs leave a consistent day and no errors', async ({ page }) => {
    const errs = watchErrors(page);
    await openScreen(page, 'live');
    const plan = page.locator('.td-card.plan');
    const tick = plan.locator('.td-task', { hasText: 'Update the on-call runbook' }).locator('.td-tickbtn');
    for (let i = 0; i < 50; i++) await tick.click();
    await expect(plan.locator('.td-num')).toHaveText('2 of 5');
    const field = page.locator('.cb-field').first();
    for (let i = 0; i < 20; i++) { await field.fill(`Soak entry ${i}`); await field.press('Enter'); }
    await expect(page.locator('.td-card.m.delivery .td-num')).toContainText('21');
    expect(errs).toEqual([]);
  });
});
