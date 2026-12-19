import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './tests',
  reporter: [['list'], ['html', { open: 'never' }]],
  snapshotPathTemplate: '{snapshotDir}/{testFileDir}/{testFileName}-snapshots/{arg}-{projectName}.png',
  use: {
    baseURL: 'https://restful-booker.herokuapp.com',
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
