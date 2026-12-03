import { test, expect } from '@playwright/test';

test('test', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('link', { name: 'Café do Centro Sem avaliações' }).click();
  await expect(page.getByRole('heading', { name: 'Como chegar.', exact: true })).toBeVisible();
  await page.getByRole('link', { name: 'Como chegar' }).click();
  await page.getByRole('combobox', { name: 'Sua origem' }).click();
  await page.getByRole('option', { name: 'Marcar início no mapa' }).click();
  await page.getByRole('region', { name: 'Map', exact: true }).click({
    position: {
      x: 683,
      y: 492
    }
  });
  await expect(page.locator('.route-summary')).toBeVisible();
  const iniciar = await page.getByRole('button', { name: 'Iniciar navegação', exact: true });
  await expect(iniciar).toBeEnabled();
  await iniciar.click();
  await expect(page.getByRole('region', { name: 'Navegação em andamento', exact: true })).toBeVisible();
});
