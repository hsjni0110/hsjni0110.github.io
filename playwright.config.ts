import { defineConfig } from '@playwright/test';

const baseURL = process.env.TEST_SITE || 'http://127.0.0.1:4321';
export default defineConfig({
  testDir: './tests',
  fullyParallel: true,
  workers: 1,
  use: { baseURL, browserName: 'chromium', channel: 'chrome' },
  webServer: process.env.TEST_SITE ? undefined : { command: 'npm run preview', url: baseURL },
});
