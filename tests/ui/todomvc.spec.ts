import { expect, test, type Page } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.goto('https://demo.playwright.dev/todomvc/#/');
});

async function addTodo(page: Page, title: string) {
  const newTodo = page.getByPlaceholder('What needs to be done?');
  await newTodo.fill(title);
  await newTodo.press('Enter');

  const todo = page.locator('.todo-list li').filter({ hasText: title });
  await expect(todo).toBeVisible();

  return todo;
}

test('adds a task to the TodoMVC list', async ({ page }) => {
  await addTodo(page, 'Review the booking details');
});

test('marks a task as completed', async ({ page }) => {
  const todo = await addTodo(page, 'Confirm the reservation');

  await todo.locator('input.toggle').check();

  await expect(todo).toHaveClass(/completed/);
  await expect(todo.locator('input.toggle')).toBeChecked();
});

test('filters the list to show completed tasks', async ({ page }) => {
  const completedTask = 'Check in the guest';
  const activeTask = 'Prepare the room';
  const completedTodo = await addTodo(page, completedTask);
  await addTodo(page, activeTask);

  await completedTodo.locator('input.toggle').check();
  await page.getByRole('link', { name: 'Completed' }).click();

  const visibleTodos = page.locator('.todo-list li');
  await expect(visibleTodos).toHaveCount(1);
  await expect(visibleTodos.first()).toContainText(completedTask);
  await expect(page.getByText(activeTask)).toHaveCount(0);
});

test('deletes a task from the list', async ({ page }) => {
  const todo = await addTodo(page, 'Cancel the duplicate reservation');

  await todo.hover();
  await todo.locator('button.destroy').click();

  await expect(todo).toHaveCount(0);
});
