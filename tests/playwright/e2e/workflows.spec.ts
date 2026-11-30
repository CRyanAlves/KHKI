import { screenshotPath } from './support/screenshot-path';
import { testImage } from './support/test-image';
import { expect, test } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.route('**/config.js', (route) => route.fulfill({ contentType: 'application/javascript', body: "window.KHKI_CONFIG = { geoapifyApiKey: '' };" }));
});

test('Explora banheiros, filtros e detalhes com alternativa explícita quando o mapa está indisponível', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('/');
  await expect(page.getByPlaceholder('Buscar banheiro ou endereço')).toBeVisible();
  await expect(page.getByText('3 banheiros encontrados')).toBeVisible();
  await expect(page.getByText('Mapa indisponível', { exact: true })).toBeVisible();
  await page.screenshot({ path: screenshotPath('explore-desktop.png'), fullPage: true });
  await page.getByRole('button', { name: 'Acessível', exact: true }).click();
  await expect(page.getByText('2 banheiros encontrados')).toBeVisible();
  await page.getByRole('button', { name: 'Acessível', exact: true }).click();
  await page.getByRole('textbox', { name: 'Buscar por nome, endereço ou região' }).fill('Cafe');
  await page.getByRole('button', { name: 'Buscar', exact: true }).click();
  await expect(page.getByText('1 banheiro encontrado', { exact: true })).toBeVisible();
  await page.getByRole('link', { name: /Café do Centro/ }).click();
  await expect(page.getByRole('heading', { name: 'Café do Centro', exact: true, level: 1 })).toBeVisible();
  await expect(page.getByText('Local fictício de demonstração.')).toHaveCount(0);
  await page.getByRole('button', { name: 'Denunciar informações deste local' }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Enviar denúncia', exact: true })).toHaveCount(0);
  await page.getByRole('button', { name: 'Cadastre-se', exact: true }).click();
  await page.getByRole('textbox', { name: 'Nome', exact: true }).fill('Pessoa denunciante');
  await page.getByRole('textbox', { name: 'E-mail', exact: true }).fill(`report-${Date.now()}@khki.test`);
  await page.getByLabel('Senha', { exact: true }).fill('Browser-report-password-123');
  await page.getByRole('button', { name: 'Criar conta', exact: true }).click();
  await expect(page.getByRole('dialog', { name: 'Denunciar conteúdo', exact: true })).toBeVisible();
  await page.keyboard.press('Tab');
  expect(await page.locator('.small-modal').evaluate((element) => element.contains(document.activeElement))).toBe(true);
  await page.getByRole('button', { name: 'Enviar denúncia', exact: true }).click();
  await expect(page.getByText('Obrigado. A denúncia foi recebida para análise.')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await page.getByRole('link', { name: 'Como chegar', exact: true }).click();
  await page.getByRole('combobox', { name: 'Sua origem' }).fill('Avenida Paulista, São Paulo');
  await page.getByRole('combobox', { name: 'Sua origem', exact: true }).press('Enter');
  await expect(page.getByRole('alert')).toContainText('Configure a chave');
  await page.screenshot({ path: screenshotPath('route-desktop.png'), fullPage: true });
  expect(errors).toEqual([]);
});

test('Preserva a intenção no cadastro e envia uma contribuição privada sem fotos', async ({ page }) => {
  const simulation = process.env['KHKI_MAPS_SIMULATION_URL'];
  await page.route('**/config.js', (route) => route.fulfill({ contentType: 'application/javascript', body: `window.KHKI_CONFIG = ${JSON.stringify({ geoapifyApiKey: 'simulation-key', geoapifyApiBaseUrl: simulation + '/v1', geoapifyMapsBaseUrl: simulation + '/v1' })};` }));
  await page.goto('/');
  await page.getByRole('link', { name: 'Cadastrar banheiro', exact: true }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.screenshot({ path: screenshotPath('login-desktop.png'), fullPage: true });
  await page.getByRole('button', { name: 'Cadastre-se', exact: true }).click();
  const email = `browser-${Date.now()}@khki.test`;
  await page.getByRole('textbox', { name: 'Nome', exact: true }).fill('Pessoa no navegador');
  await page.getByRole('textbox', { name: 'E-mail', exact: true }).fill(email);
  await page.getByLabel('Senha', { exact: true }).fill('Browser-test-password-123');
  await page.getByRole('button', { name: 'Criar conta', exact: true }).click();
  await expect(page).toHaveURL(/\/cadastrar$/);
  await page.getByRole('combobox', { name: 'Categoria do local' }).selectOption('Outro');
  await page.getByRole('textbox', { name: 'Nome do estabelecimento ou espaço' }).fill('Banheiro do teste no navegador');
  await page.getByRole('combobox', { name: 'Endereço completo' }).fill('Rua de teste, 100 — São Paulo');
  await page.screenshot({ path: screenshotPath('register-desktop.png'), fullPage: true });
  await page.getByRole('combobox', { name: 'Endereço completo' }).press('Enter');
  await expect(page.locator('.registration-draft-pin')).toBeVisible();
  await page.getByRole('button', { name: 'Continuar', exact: true }).click();
  await page.getByLabel('Papel higiênico', { exact: true }).check();
  await expect(page.getByRole('combobox', { name: 'Horário de funcionamento', exact: true })).toHaveValue('unknown');
  await page.getByRole('button', { name: 'Continuar', exact: true }).click();
  await page.getByRole('button', { name: 'Enviar para análise', exact: true }).click();
  await expect(page.getByRole('heading', { name: /Recebemos seu cadastro/ })).toBeVisible();
  await page.getByRole('link', { name: 'Ver minhas contribuições' }).click();
  await expect(page.getByRole('heading', { name: 'Banheiro do teste no navegador' })).toBeVisible();
  await expect(page.getByText('Em análise', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Sair da conta' }).click();
  await expect(page.getByRole('button', { name: 'Entrar', exact: true })).toBeVisible();
  await page.getByRole('textbox', { name: 'Buscar por nome, endereço ou região' }).fill('Banheiro do teste no navegador');
  await page.getByRole('button', { name: 'Buscar', exact: true }).click();
  await expect(page.getByText('0 banheiros encontrados')).toBeVisible();
});

test('Publica uma avaliação negativa após moderação humana e preserva a auditoria', async ({ page }) => {
  test.skip(!process.env['KHKI_TEST_ADMIN_PASSWORD'], 'Use o executor isolado npm test para validar a moderação.');
  await page.goto('/');
  await page.getByRole('link', { name: /Café do Centro/ }).click();
  await page.getByRole('link', { name: 'Avaliar', exact: true }).click();
  await page.getByRole('button', { name: 'Cadastre-se', exact: true }).click();
  await page.getByRole('textbox', { name: 'Nome', exact: true }).fill('Avaliador de teste');
  await page.getByRole('textbox', { name: 'E-mail', exact: true }).fill(`review-${Date.now()}@khki.test`);
  await page.getByLabel('Senha', { exact: true }).fill('Browser-review-password-123');
  await page.getByRole('button', { name: 'Criar conta', exact: true }).click();
  await expect(page).toHaveURL(/\/avaliar$/);
  await page.getByRole('button', { name: 'Limpeza: 1 de 5', exact: true }).click();
  await page.getByRole('button', { name: 'Estrutura: 2 de 5', exact: true }).click();
  await page.getByRole('textbox', { name: 'Sua experiência' }).fill('Experiência negativa: limpeza e estrutura precisam melhorar.');
  await page.getByRole('button', { name: 'Enviar avaliação' }).click();
  await expect(page.getByRole('heading', { name: 'Avaliação em análise' })).toBeVisible();
  await page.getByRole('button', { name: 'Sair da conta' }).click();
  await page.getByRole('button', { name: 'Entrar', exact: true }).click();
  await page.getByRole('textbox', { name: 'E-mail', exact: true }).fill(process.env['KHKI_TEST_ADMIN_EMAIL']!);
  await page.getByLabel('Senha', { exact: true }).fill(process.env['KHKI_TEST_ADMIN_PASSWORD']!);
  await page.getByRole('button', { name: 'Entrar', exact: true }).last().click();
  await page.getByRole('link', { name: 'Moderação', exact: true }).click();
  await page.getByRole('button', { name: /^Avaliações \(/ }).click();
  await page.getByRole('button', { name: /Analisar Avaliação: Café do Centro/ }).click();
  await expect(page.getByText('Experiência negativa: limpeza e estrutura precisam melhorar.')).toBeVisible();
  await page.getByRole('textbox', { name: 'Motivo da decisão ou encerramento' }).fill('Crítica negativa válida, sem violação das regras de conteúdo.');
  await page.screenshot({ path: screenshotPath('admin-desktop.png'), fullPage: true });
  await page.getByRole('button', { name: 'Aprovar', exact: true }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Confirmar aprovação', exact: true }).click();
  await expect(page.getByText('Decisão registrada com responsável, data e motivo.')).toBeVisible();
  await expect(page.locator('.review-history')).toContainText('Histórico deste cadastro (1)');
  await expect(page.locator('.review-history')).toContainText('Crítica negativa válida, sem violação das regras de conteúdo.');
  await page.getByRole('link', { name: 'Explorar', exact: true }).click();
  await page.getByRole('link', { name: /Café do Centro/ }).click();
  await expect(page.getByText('Experiência negativa: limpeza e estrutura precisam melhorar.')).toBeVisible();
  await expect(page.getByText('(1 avaliação)', { exact: true })).toBeVisible();
  await page.screenshot({ path: screenshotPath('details-desktop.png'), fullPage: true });
});

test('Preserva o leiaute do celular, o login por teclado e os tokens de tema', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await expect(page.locator('.mobile-results-summary')).toContainText('3 resultados');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  await page.screenshot({ path: screenshotPath('explore-mobile.png'), fullPage: true });
  await page.getByRole('button', { name: 'Abrir sua conta', exact: true }).click();
  await page.getByRole('button', { name: 'Entrar ou criar conta', exact: true }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await page.evaluate(() => document.documentElement.style.setProperty('--color-accent', 'rgb(220, 180, 90)'));
  await page.getByRole('button', { name: 'Abrir sua conta', exact: true }).click();
  await expect.poll(() => page.getByRole('button', { name: 'Entrar ou criar conta', exact: true }).evaluate((element) => getComputedStyle(element).backgroundColor)).toBe('rgb(220, 180, 90)');
});

test('Mantém a foto privada e a modera junto com a avaliação após o login contextual', async ({ page, browser, baseURL }) => {
  test.skip(!process.env['KHKI_TEST_ADMIN_PASSWORD'], 'Use npm test para executar com administrador isolado.');
  await page.goto('/');
  await page.getByRole('link', { name: /Café do Centro/ }).click();
  await page.getByRole('link', { name: 'Avaliar', exact: true }).click();
  const login = page.getByRole('dialog');
  await login.getByRole('textbox', { name: 'E-mail', exact: true }).fill(process.env['KHKI_TEST_ADMIN_EMAIL']!);
  await login.getByLabel('Senha', { exact: true }).fill(process.env['KHKI_TEST_ADMIN_PASSWORD']!);
  await login.getByRole('button', { name: 'Entrar', exact: true }).click();
  await expect(page).toHaveURL(/\/avaliar$/);
  await page.getByRole('button', { name: 'Limpeza: 4 de 5', exact: true }).click();
  await page.getByRole('button', { name: 'Estrutura: 3 de 5', exact: true }).click();
  await page.getByRole('textbox', { name: 'Sua experiência' }).fill('Avaliação com foto para verificar a moderação conjunta.');
  await page.locator('app-review input[type=file]').setInputFiles(testImage());
  const created = page.waitForResponse((response) => new URL(response.url()).pathname.endsWith('/reviews') && response.request().method() === 'POST');
  const uploaded = page.waitForResponse((response) => new URL(response.url()).pathname.endsWith('/photos') && response.request().method() === 'POST');
  await page.getByRole('button', { name: 'Enviar avaliação', exact: true }).click();
  const review = await (await created).json();
  const upload = await uploaded;
  expect(upload.status()).toBe(201);
  expect((await upload.json()).id).toBe(review.id);
  await expect(page.getByRole('heading', { name: 'Avaliação em análise' })).toBeVisible();
  const detail = await (await page.request.get('/api/admin/content/REVIEW/' + review.id)).json();
  expect(detail.photos).toHaveLength(1);
  const imageUrl = new URL('/api/photos/' + detail.photos[0].id, baseURL).href;
  const visitor = await browser.newContext();
  try {
    expect((await visitor.request.get(imageUrl)).status()).toBe(404);
    await page.getByRole('link', { name: 'Moderação', exact: true }).click();
    await page.getByRole('button', { name: /^Avaliações \(/ }).click();
    await page
      .locator('.queue-table tbody tr')
      .filter({ has: page.locator('img[src$="' + detail.photos[0].id + '"]') })
      .getByRole('button', { name: 'Analisar Avaliação: Café do Centro', exact: true })
      .click();
    await expect(page.getByRole('button', { name: 'Ampliar foto anexada' })).toBeVisible();
    const reason = 'Avaliação de teste rejeitada para verificar a privacidade do anexo.';
    await page.getByRole('textbox', { name: 'Motivo da decisão ou encerramento' }).fill(reason);
    await page.getByRole('button', { name: 'Rejeitar', exact: true }).click();
    await page.getByRole('dialog').getByRole('button', { name: 'Confirmar rejeição', exact: true }).click();
    await expect(page.getByText('Decisão registrada com responsável, data e motivo.')).toBeVisible();
    expect((await visitor.request.get(imageUrl)).status()).toBe(404);
    await page.getByRole('link', { name: 'Minhas contribuições', exact: true }).click();
    const contribution = page.locator('.contribution-row').filter({ hasText: reason });
    await expect(contribution.getByText('Rejeitado', { exact: true })).toBeVisible();
    await expect(contribution).toContainText(reason);
  } finally {
    await visitor.close();
  }
});
