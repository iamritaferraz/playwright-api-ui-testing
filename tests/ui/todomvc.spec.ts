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

test('does not add an empty task', async ({ page }) => {
  await page.getByPlaceholder('What needs to be done?').press('Enter');

  await expect(page.locator('.todo-list li')).toHaveCount(0);
});

test('marks a task as completed', async ({ page }) => {
  const todo = await addTodo(page, 'Confirm the reservation');

  await todo.locator('input.toggle').check();

  await expect(todo).toHaveClass(/completed/);
  await expect(todo.locator('input.toggle')).toBeChecked();
});

test('reactivates a completed task', async ({ page }) => {
  const todo = await addTodo(page, 'Confirm the reservation');
  const checkbox = todo.locator('input.toggle');

  await checkbox.check();
  await checkbox.uncheck();

  await expect(todo).not.toHaveClass(/completed/);
  await expect(checkbox).not.toBeChecked();
});

test('edits an existing task', async ({ page }) => {
  const originalTitle = 'Confirm the guest details';
  const updatedTitle = 'Confirm the guest arrival time';
  const todo = await addTodo(page, originalTitle);

  await todo.locator('label').dblclick();

  const editor = todo.locator('input.edit');
  await expect(editor).toBeVisible();
  await editor.fill(updatedTitle);
  await editor.press('Enter');

  const updatedTodo = page.locator('.todo-list li').filter({ hasText: updatedTitle });
  await expect(updatedTodo).toContainText(updatedTitle);
  await expect(page.getByText(originalTitle)).toHaveCount(0);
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

test('clears completed tasks without removing active tasks', async ({ page }) => {
  const completedTodo = await addTodo(page, 'Archive the old reservation');
  const activeTodo = await addTodo(page, 'Prepare the new reservation');

  await completedTodo.locator('input.toggle').check();
  await page.getByRole('button', { name: 'Clear completed' }).click();

  await expect(completedTodo).toHaveCount(0);
  await expect(activeTodo).toBeVisible();
});

test('keeps a task after reloading the page', async ({ page }) => {
  const task = 'Review the stored reservation';
  await addTodo(page, task);

  await page.reload();

  await expect(page.locator('.todo-list li').filter({ hasText: task })).toBeVisible();
});

test('deletes a task from the list', async ({ page }) => {
  const todo = await addTodo(page, 'Cancel the duplicate reservation');

  await todo.hover();
  await todo.locator('button.destroy').click();

  await expect(todo).toHaveCount(0);
});
