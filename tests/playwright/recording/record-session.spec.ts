import { expect, test } from '@playwright/test';

test.use({
  permissions: ['geolocation'],
  geolocation: {
    latitude: -23.556,
    longitude: -46.658
  }
});

test('Abre o KHKI para gravar interações pelo Inspector', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByPlaceholder('Buscar banheiro ou endereço')).toBeVisible();
  expect(await page.evaluate(() => !!window.KHKI_CONFIG?.geoapifyApiKey?.trim()), 'Configure GEOAPIFY_API_KEY no .env da raiz ou no ambiente para gravar com o mapa real.').toBe(true);
  await expect(page.locator('app-map .maplibregl-canvas')).toBeVisible({ timeout: 30000 });
  await expect(page.locator('app-map .map-loading')).toBeHidden({ timeout: 30000 });
  await expect(page.locator('app-map .map-placeholder'), 'O mapa real não carregou. Confira a conexão, a quota e as restrições de domínio da chave Geoapify.').toBeHidden();
  console.log('KHKI aberto em ' + page.url() + ' com Geoapify real. No Inspector, ative Record para gravar. Copie o código antes de clicar em Resume para encerrar.');
  await page.pause();
});
