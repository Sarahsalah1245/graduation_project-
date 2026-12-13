import { defineConfig, devices } from '@playwright/test';

// Browser checks of the admin app. The API is mocked per test (page.route), so no stack is needed;
// the real-stack check is the manual run in docs/DEMO.md. Desktop Chromium, Arabic and English.
export default defineConfig({
  testDir: './e2e',
  timeout: 30_000,
  use: { baseURL: 'http://127.0.0.1:5173', trace: 'retain-on-failure' },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 960 } } }],
  webServer: { command: 'npm run dev', url: 'http://127.0.0.1:5173', reuseExistingServer: true, timeout: 60_000 },
});
