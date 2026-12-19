import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './tests',
  reporter: [
    ['list'],
    ['html', { open: 'never' }],
    ['junit', { outputFile: 'test-results/junit.xml' }],
    ['json', { outputFile: 'test-results/results.json' }],
  ],
  snapshotPathTemplate: '{snapshotDir}/{testFileDir}/{testFileName}-snapshots/{arg}-{projectName}.png',
  timeout: 30_000,
  expect: {
    timeout: 5_000,
  },
  retries: process.env.CI ? 1 : 0,
  use: {
    baseURL: 'https://restful-booker.herokuapp.com',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
  },
  projects: [
    {
      name: 'chromium-api',
      testMatch: '**/api/**/*.spec.ts',
      use: { browserName: 'chromium' },
    },
    {
      name: 'chromium',
      testMatch: '**/ui/**/*.spec.ts',
      use: { browserName: 'chromium', viewport: { width: 1280, height: 720 } },
    },
    {
      name: 'firefox',
      testMatch: '**/ui/**/*.spec.ts',
      use: { browserName: 'firefox', viewport: { width: 1280, height: 720 } },
    },
    {
      name: 'webkit',
      testMatch: '**/ui/**/*.spec.ts',
      use: { browserName: 'webkit', viewport: { width: 1280, height: 720 } },
    },
    {
      name: 'mobile-chromium',
      testMatch: '**/ui/**/*.spec.ts',
      use: { browserName: 'chromium', ...devices['iPhone 13'] },
    },
  ],
});
