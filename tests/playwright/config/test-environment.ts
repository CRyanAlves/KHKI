import { randomBytes } from 'node:crypto';
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

export function prepareTestEnvironment() {
  const directory = resolve(__dirname, '..');
  const root = resolve(directory, '../..');
  const results = resolve(directory, 'results');
  const apiPort = Number(process.env['KHKI_TEST_API_PORT'] || 8082);
  if (!Number.isInteger(apiPort) || apiPort < 1024 || apiPort > 65535 || [4202, 4900].includes(apiPort)) throw new Error('Porta da API de testes inválida ou reservada para outro serviço de teste.');
  const baseURL = 'http://127.0.0.1:4202';
  const apiURL = 'http://127.0.0.1:' + apiPort;
  mkdirSync(results, { recursive: true });
  writeFileSync(resolve(results, 'browser-proxy.json'), JSON.stringify({ '/api': { target: apiURL, secure: false, changeOrigin: true } }));
  process.env['KHKI_TEST_ADMIN_EMAIL'] = 'browser-admin@khki.test';
  process.env['KHKI_TEST_ADMIN_PASSWORD'] ||= randomBytes(24).toString('hex');
  process.env['KHKI_MAPS_SIMULATION_URL'] = 'http://127.0.0.1:4900/geoapify';
  const environment = {
    PORT: String(apiPort),
    DATABASE_URL: 'jdbc:h2:mem:browser;MODE=PostgreSQL;DATABASE_TO_LOWER=TRUE;DB_CLOSE_DELAY=-1',
    DATABASE_USER: 'sa',
    DATABASE_PASSWORD: '',
    SPRING_PROFILES_ACTIVE: '',
    MEDIA_STORAGE_DRIVER: 'local',
    MEDIA_STORAGE_DIRECTORY: resolve(results, 'browser-media'),
    MEDIA_MIGRATE_LEGACY: 'false',
    DEMO_DATA: 'true',
    ADMIN_EMAIL: process.env['KHKI_TEST_ADMIN_EMAIL'],
    ADMIN_PASSWORD: process.env['KHKI_TEST_ADMIN_PASSWORD'],
    FRONTEND_ORIGIN: baseURL,
    COOKIE_SECURE: 'false'
  };
  return { directory, root, results, baseURL, apiURL, environment };
}
