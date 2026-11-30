import { defineConfig } from '@playwright/test';
import { resolve } from 'node:path';
import baseConfig from './playwright.base.config';
import { prepareTestEnvironment } from './config/test-environment';

const { directory, root, results, baseURL, apiURL, environment } = prepareTestEnvironment();
const logFile = (name: string) => '"' + resolve(results, name).replaceAll('\\', '/') + '"';

export default defineConfig({
  ...baseConfig,
  use: { ...baseConfig.use, baseURL },
  webServer: [
    {
      name: 'Geoapify de teste',
      command: 'node fixtures/geoapify.cjs > ' + logFile('browser-maps.log') + ' 2>&1',
      cwd: directory,
      url: 'http://127.0.0.1:4900/geoapify/health',
      timeout: 30000,
      reuseExistingServer: false
    },
    {
      name: 'API Spring Boot',
      command: (process.platform === 'win32' ? 'mvn.cmd' : 'mvn') + ' spring-boot:run -q > ' + logFile('browser-api.log') + ' 2>&1',
      cwd: resolve(root, 'backend'),
      url: apiURL + '/api/health',
      env: environment,
      timeout: 180000,
      reuseExistingServer: false
    },
    {
      name: 'Frontend Angular',
      command: 'node node_modules/@angular/cli/bin/ng.js serve --host 127.0.0.1 --port 4202 --proxy-config ../tests/playwright/results/browser-proxy.json > ' + logFile('browser-frontend.log') + ' 2>&1',
      cwd: resolve(root, 'frontend'),
      url: baseURL,
      timeout: 180000,
      reuseExistingServer: false
    }
  ]
});
