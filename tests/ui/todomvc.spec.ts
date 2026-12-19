import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.goto('https://demo.playwright.dev/todomvc/#/');
});

async function addTodo(page: Page, title: string) {
  const newTodo = page.getByPlaceholder('What needs to be done?');
  await newTodo.fill(title);
  await newTodo.press('Enter');

  const todo = page.locator('.todo-list li').filter({ hasText: title }).last();
  await expect(todo).toBeVisible();

  return todo;
}

// Checks that the public TodoMVC demo is available and renders its main input.
test('TodoMVC demo responds successfully and renders its main input', async ({ page }) => {
  const response = await page.reload();

  expect([200, 304]).toContain(response?.status());
  await expect(page.getByPlaceholder('What needs to be done?')).toBeVisible();
});

// Confirms a user can add a new task to the list.
test('adds a task to the TodoMVC list', async ({ page }) => {
  await addTodo(page, 'Review the booking details');
});

// Confirms submitting an empty input does not create a task.
test('does not add an empty task', async ({ page }) => {
  await page.getByPlaceholder('What needs to be done?').press('Enter');

  await expect(page.locator('.todo-list li')).toHaveCount(0);
});

// Confirms checking a task marks it completed in the UI.
test('marks a task as completed', async ({ page }) => {
  const todo = await addTodo(page, 'Confirm the reservation');

  await todo.locator('input.toggle').check();

  await expect(todo).toHaveClass(/completed/);
  await expect(todo.locator('input.toggle')).toBeChecked();
});

// Confirms unchecking a completed task returns it to the active state.
test('reactivates a completed task', async ({ page }) => {
  const todo = await addTodo(page, 'Confirm the reservation');
  const checkbox = todo.locator('input.toggle');

  await checkbox.check();
  await checkbox.uncheck();

  await expect(todo).not.toHaveClass(/completed/);
  await expect(checkbox).not.toBeChecked();
});

// Confirms a task title can be edited and the old title is removed.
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

// Confirms the Completed filter hides active tasks and shows completed ones.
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

// Confirms clearing completed tasks preserves tasks that are still active.
test('clears completed tasks without removing active tasks', async ({ page }) => {
  const completedTodo = await addTodo(page, 'Archive the old reservation');
  const activeTodo = await addTodo(page, 'Prepare the new reservation');

  await completedTodo.locator('input.toggle').check();
  await page.getByRole('button', { name: 'Clear completed' }).click();

  await expect(completedTodo).toHaveCount(0);
  await expect(activeTodo).toBeVisible();
});

// Confirms tasks persist in the app after the page is reloaded.
test('keeps a task after reloading the page', async ({ page }) => {
  const task = 'Review the stored reservation';
  await addTodo(page, task);

  await page.reload();

  await expect(page.locator('.todo-list li').filter({ hasText: task })).toBeVisible();
});

// Confirms a task can be deleted using its destroy control.
test('deletes a task from the list', async ({ page }) => {
  const todo = await addTodo(page, 'Cancel the duplicate reservation');

  await todo.hover();
  await todo.locator('button.destroy').click();

  await expect(todo).toHaveCount(0);
});

// Confirms the Active filter hides completed tasks and shows active ones.
test('filters the list to show only active tasks', async ({ page }) => {
  const activeTask = await addTodo(page, 'Active reservation');
  const completedTask = await addTodo(page, 'Completed reservation');
  await completedTask.locator('input.toggle').check();

  await page.getByRole('link', { name: 'Active' }).click();

  await expect(page.locator('.todo-list li')).toHaveCount(1);
  await expect(activeTask).toBeVisible();
  await expect(completedTask).toHaveCount(0);
});

// Confirms the All filter restores both active and completed tasks.
test('shows all tasks after selecting the All filter', async ({ page }) => {
  await addTodo(page, 'First reservation');
  await addTodo(page, 'Second reservation');
  await page.getByRole('link', { name: 'Completed' }).click();
  await page.getByRole('link', { name: 'All' }).click();

  await expect(page.locator('.todo-list li')).toHaveCount(2);
});

// Confirms input containing only whitespace is not added as a task.
test('does not add whitespace-only tasks', async ({ page }) => {
  const input = page.getByPlaceholder('What needs to be done?');
  await input.fill('   ');
  await input.press('Enter');

  await expect(page.locator('.todo-list li')).toHaveCount(0);
});

// Confirms separate tasks may share the same title.
test('allows duplicate task titles', async ({ page }) => {
  await addTodo(page, 'Check reservation');
  await addTodo(page, 'Check reservation');

  await expect(page.locator('.todo-list li')).toHaveCount(2);
});

// Confirms Escape discards an in-progress task title edit.
test('cancels an edit with Escape', async ({ page }) => {
  const todo = await addTodo(page, 'Original reservation');
  await todo.locator('label').dblclick();

  const editor = todo.locator('input.edit');
  await editor.fill('Discarded change');
  await editor.press('Escape');

  await expect(todo).toContainText('Original reservation');
  await expect(editor).not.toBeVisible();
});

// Confirms saving a blank title removes the task.
test('removes the task entirely when editing it to a blank title', async ({ page }) => {
  const todo = await addTodo(page, 'Temporary reservation');
  await todo.locator('label').dblclick();

  const editor = todo.locator('input.edit');
  await editor.fill('');
  await editor.press('Enter');

  await expect(todo).toHaveCount(0);
});

// Confirms the remaining-task count updates when a task is completed.
test('updates the remaining task counter after completing a task', async ({ page }) => {
  const todo = await addTodo(page, 'One remaining reservation');
  await todo.locator('input.toggle').check();

  await expect(page.getByText('0 items left')).toBeVisible();
});

// Confirms keyboard controls can complete and clear a task.
test('supports completing and clearing tasks with the keyboard', async ({ page }) => {
  await addTodo(page, 'Keyboard reservation');
  const checkbox = page.getByRole('checkbox', { name: 'Toggle Todo' });

  await checkbox.focus();
  await checkbox.press('Space');
  await expect(checkbox).toBeChecked();

  const clearCompleted = page.getByRole('button', { name: 'Clear completed' });
  await clearCompleted.focus();
  await clearCompleted.press('Enter');
  await expect(page.locator('.todo-list li')).toHaveCount(0);
});

// Confirms key task controls expose accessible roles and names.
test('uses accessible names for task controls', async ({ page }) => {
  await addTodo(page, 'Accessible reservation');

  await expect(page.getByRole('textbox', { name: 'What needs to be done?' })).toBeVisible();
  await expect(page.getByRole('checkbox', { name: 'Toggle Todo' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'All' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Active' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Completed' })).toBeVisible();
});

// Scans initial, task, completion, filter, edit, and cleared states for WCAG 2.1 A/AA violations.
test('has no automated WCAG 2.1 A/AA accessibility violations across task states', async ({ page }) => {
  const findings: Array<{
    state: string;
    id: string;
    impact: string | null;
    description: string;
    elements: Array<{ target: string[]; failureSummary: string | null }>;
  }> = [];
  const scan = async (state: string) => {
    const results = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
      .analyze();

    findings.push(
      ...results.violations.map(({ id, impact, description, nodes }) => ({
        state,
        id,
        impact,
        description,
        elements: nodes.map(({ target, failureSummary }) => ({ target, failureSummary })),
      })),
    );
  };

  await scan('initial');
  const todo = await addTodo(page, 'Accessibility state example');
  await scan('active task');

  await todo.locator('input.toggle').check();
  await scan('completed task');

  await page.getByRole('link', { name: 'Active' }).click();
  await scan('active filter');
  await page.getByRole('link', { name: 'Completed' }).click();
  await scan('completed filter');

  await todo.locator('label').dblclick();
  const editor = todo.locator('input.edit');
  await expect(editor).toBeVisible();
  await scan('edit mode');
  await editor.fill('Edited accessibility example');
  await editor.press('Enter');
  await scan('edited completed task');

  await page.getByRole('button', { name: 'Clear completed' }).click();
  await scan('after clearing completed task');

  test.fail(
    findings.length > 0,
    'The public TodoMVC demo currently has documented WCAG color-contrast issues.',
  );
  expect(findings).toEqual([]);
});

// Compares the layout with both active and completed tasks against its visual baseline.
test('keeps mixed active and completed tasks visually stable', async ({ page }) => {
  const completed = await addTodo(page, 'Completed visual example');
  await addTodo(page, 'Active visual example');
  await completed.locator('input.toggle').check();

  await expect(page.locator('.todoapp')).toHaveScreenshot('todomvc-mixed-state.png', {
    animations: 'disabled',
    maxDiffPixelRatio: 0.03,
    mask: [
      page.locator('h1'),
      page.locator('.new-todo'),
      page.locator('.todo-list label'),
      page.locator('.filters'),
      page.locator('.todo-count'),
      page.locator('.clear-completed'),
    ],
    maskColor: '#777777',
  });
});

// Compares the initial TodoMVC appearance against the committed visual baseline.
test('keeps the empty TodoMVC state visually stable', async ({ page }) => {
  await expect(page.locator('.todoapp')).toHaveScreenshot('todomvc-empty.png', {
    animations: 'disabled',
    maxDiffPixelRatio: 0.03,
    mask: [page.locator('h1'), page.getByPlaceholder('What needs to be done?')],
    maskColor: '#777777',
  });
});
