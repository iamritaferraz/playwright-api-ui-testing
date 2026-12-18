import { expect, test } from '@playwright/test';

test('adds a task to the TodoMVC list', async ({ page }) => {
  await page.goto('https://demo.playwright.dev/todomvc/#/');

  const task = 'Review the booking details';
  const newTodo = page.getByPlaceholder('What needs to be done?');
  await newTodo.fill(task);
  await newTodo.press('Enter');

  await expect(page.getByText(task)).toBeVisible();
});
