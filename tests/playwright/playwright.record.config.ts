import { defineConfig } from '@playwright/test';
import config from './playwright.config';

export default defineConfig({
  ...config,
  webServer: (Array.isArray(config.webServer) ? config.webServer : [])
    .filter((server) => server.name !== 'Geoapify de teste')
    .map((server) =>
      server.name === 'Frontend Angular'
        ? {
            ...server,
            command: 'node ../scripts/generate-config.cjs && ' + server.command
          }
        : server
    ),
  testDir: './recording',
  timeout: 0,
  globalTimeout: 0,
  retries: 0,
  reporter: 'list',
  outputDir: './results/recording-artifacts',
  use: {
    ...config.use,
    headless: false,
    screenshot: 'off',
    trace: 'off',
    video: 'off'
  }
});
