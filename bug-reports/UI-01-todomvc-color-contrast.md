# UI-01: TodoMVC has insufficient color contrast

## Description

The public TodoMVC demo uses low-contrast colors for its title, footer, and task
labels, making some text difficult to read.

## Actual result

Automated axe-core scanning reports WCAG color-contrast violations across the
initial, active, completed, filtered, and edited task states.

## Expected result

Text should meet WCAG 2.1 A/AA contrast thresholds.

## Evidence

- Automated expected-failure check:
  `has no automated WCAG 2.1 A/AA accessibility violations across task states`
- Axe violation details are included in Playwright failure evidence.
