import { defineConfig } from '@playwright/test';

/**
 * End-to-end tests run against the production build (`astro preview`).
 * By default they use the Microsoft Edge already installed on Windows (no browser download).
 * Elsewhere: `npx playwright install chromium` and run with PW_CHANNEL=chromium.
 */
const channel = process.env.PW_CHANNEL ?? 'msedge';
const port = Number(process.env.PORT ?? 4321);

export default defineConfig({
  testDir: 'tests/e2e',
  timeout: 30_000,
  expect: { timeout: 5_000 },
  fullyParallel: true,
  workers: process.env.CI ? 2 : 4,
  reporter: [['list']],
  use: {
    baseURL: `http://127.0.0.1:${port}`,
    channel: channel === 'chromium' ? undefined : channel,
    locale: 'ru-RU',
    trace: 'off',
  },
  webServer: {
    command: `npm run preview -- --host 127.0.0.1 --port ${port}`,
    url: `http://127.0.0.1:${port}`,
    reuseExistingServer: true,
    timeout: 60_000,
  },
});
