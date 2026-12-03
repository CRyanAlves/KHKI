import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './e2e',
  fullyParallel: false,
  forbidOnly: !!process.env['CI'],
  workers: 1,
  retries: process.env['CI'] ? 1 : 0,
  timeout: 45000,
  outputDir: './results/artifacts',
  use: {
    baseURL: process.env['KHKI_BASE_URL'] || 'http://127.0.0.1:4200',
    browserName: 'chromium',
    screenshot: 'only-on-failure',
    trace: 'retain-on-failure',
    video: 'retain-on-failure'
  },
  projects: [
    {
      name: 'desktop',
      use: {
        ...devices['Desktop Chrome'],
        viewport: { width: 1440, height: 1000 }
      }
    }
  ],
  reporter: [['list'], ['html', { open: 'never', outputFolder: './results/report' }]]
});
