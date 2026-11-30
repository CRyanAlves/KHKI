# Testes com Playwright no KHKI

O Playwright abre um Chromium e usa a interface como uma pessoa: preenche campos, clica, navega e verifica o resultado. As verificações com `expect` determinam se o comportamento está correto. Clicar sem verificar o resultado não comprova o funcionamento do fluxo.

## Preparação em outro computador

Use Windows, Node.js 22.12 ou superior na linha 22, Java 17 e Maven disponíveis no PATH. Na raiz do repositório:

```bash
npm --prefix frontend ci
npm --prefix tests/playwright ci
npm run test:e2e:install
```

No PowerShell, use `npm.cmd` se a execução de `npm.ps1` estiver bloqueada. Não é necessário iniciar Docker, PostgreSQL nem a aplicação para a execução isolada. O Maven precisa conseguir baixar as dependências na primeira execução.

## Comandos na raiz do projeto

| Comando                           | Finalidade                                                          |
| --------------------------------- | ------------------------------------------------------------------- |
| `npm test` ou `npm run test:e2e`  | Executa toda a suíte em segundo plano.                              |
| `npm run test:e2e:headed`         | Executa toda a suíte com navegador visível.                         |
| `npm run test:e2e:demo`           | Demonstra os fluxos de `workflows.spec.ts` com navegador visível.   |
| `npm run test:e2e:ui`             | Abre a interface do Playwright para selecionar e acompanhar testes. |
| `npm run test:report`             | Abre o relatório HTML da última execução.                           |
| `npm run test:e2e:record:running` | Inicia o ambiente isolado e abre o KHKI com o Inspector.            |

Para executar somente um arquivo ou cenário:

```bash
npm run test:e2e -- review-form.spec.ts
npm run test:e2e -- e2e/workflows.spec.ts --grep "Preserva a intenção no cadastro"
```

Os argumentos depois de `--` chegam diretamente à CLI do Playwright. `Ctrl+C` interrompe a execução e o Playwright encerra os servidores que iniciou. Feche a interface de testes ao terminar a execução em modo UI.

## Como a execução isolada funciona

A opção oficial `webServer`, em `tests/playwright/playwright.config.ts`, inicia os seguintes serviços:

1. Spring Boot em `127.0.0.1:8082`, com H2 em memória, dados de demonstração e uma conta administrativa temporária.
2. Angular em `127.0.0.1:4202`, com proxy de `/api` para a API de testes.
3. Servidor HTTP de mapas em `127.0.0.1:4900`, definido em `tests/playwright/fixtures/geoapify.cjs`.

O Playwright aguarda as URLs de saúde dos servidores antes de executar os testes. Cada entrada define `command`, `cwd`, `url`, `env` quando necessário e `timeout`. A senha administrativa é aleatória e permanece no ambiente dos processos. O armazenamento de imagens usa a pasta ignorada `tests/playwright/results/browser-media`, sem utilizar o bucket de produção. Ao terminar ou falhar, o próprio Playwright encerra os processos que iniciou. Os dados do H2 desaparecem com o encerramento da API. Os arquivos de diagnóstico permanecem para consulta.

As portas precisam estar livres. Uma aplicação aberta em 8080/4200 pode continuar funcionando, pois os testes isolados utilizam portas diferentes. O auxiliar `config/test-environment.ts` prepara as variáveis, a senha temporária e o proxy, sem iniciar processos nem ler o `.env` do projeto. A configuração substitui banco, perfil Spring e armazenamento para a execução de testes. `reuseExistingServer: false` impede reutilizar um servidor já aberto nas portas de teste.

Para testar uma aplicação que você já iniciou em 8080/4200, use na raiz:

```bash
npm --prefix tests/playwright run test:running
```

Esse comando usa `playwright.base.config.ts`, que não possui `webServer` e não inicia nem encerra os serviços existentes. O destino padrão é `http://127.0.0.1:4200`; `KHKI_BASE_URL` permite escolher outro destino de teste. Os cenários que exigem administrador ou simulador de mapas precisam das respectivas variáveis `KHKI_TEST_ADMIN_EMAIL`, `KHKI_TEST_ADMIN_PASSWORD` e `KHKI_MAPS_SIMULATION_URL`. Prefira o modo isolado para a demonstração.

## O que cada grupo realmente comprova

| Exemplo                                                        | Execução                                                                                          | O que comprova                                                                                           |
| -------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| `workflows.spec.ts`                                            | Interface Angular, API Spring e H2 reais. Geoapify local simulado nos cenários que precisam dele. | Fluxos integrados de cadastro, autenticação, contribuições, avaliação, moderação e privacidade de fotos. |
| `registration.spec.ts`                                         | Interface e autenticação reais, com mapas locais e interceptações específicas conforme o cenário. | Etapas, validações, rascunho, seleção de endereço e comportamento do cadastro.                           |
| `auth-session.spec.ts`, `review-form.spec.ts`                  | Respostas da API interceptadas com `page.route`.                                                  | Estados da interface, falhas controladas, sessão, upload e bloqueio de envio duplicado.                  |
| Casos sem `page`, em arquivos como `feature-workflows.spec.ts` | Funções TypeScript diretamente.                                                                   | Regras auxiliares, sem navegador nem requisição ao backend.                                              |

Uma interceptação com `route.fulfill` substitui a resposta daquele endpoint. Uma interceptação com `route.fallback` permite que a requisição continue. Portanto, cada cenário precisa ser lido para identificar o que simula. A suíte usa o Playwright como executor, mas nem todo caso é um E2E completo.

H2 em modo de compatibilidade PostgreSQL mantém os testes independentes de um servidor de banco. Ele não comprova todas as particularidades do PostgreSQL. Os mapas locais não comprovam disponibilidade, quota ou desempenho do Geoapify real. Os testes não medem capacidade de carga como o JMeter.

## Arquivos principais

- `tests/playwright/playwright.config.ts`: configuração principal com `webServer` para iniciar, aguardar e encerrar os três serviços.
- `tests/playwright/e2e/*.spec.ts`: cenários e verificações em português.
- `tests/playwright/playwright.base.config.ts`: opções comuns e execução contra serviços já iniciados.
- `tests/playwright/playwright.record.config.ts` e `recording/record-session.spec.ts`: sessão manual de gravação com inicialização automática, fora da suíte normal.
- `tests/playwright/config/test-environment.ts`: variáveis isoladas, senha administrativa temporária e arquivo de proxy.
- `tests/playwright/fixtures/geoapify.cjs`: respostas HTTP locais para geocodificação e rotas.
- `tests/playwright/e2e/support/test-image.ts`: caminhos das fotos de teste calculados a partir do arquivo, sem depender da pasta do terminal.
- `tests/playwright/e2e/support/screenshot-path.ts`: destino das capturas dentro de `results/screenshots`, independente da pasta do terminal.
- `tests/playwright/package.json` e `package-lock.json`: dependência do Playwright e instalação reproduzível.
- `package.json`: comandos executados na raiz.

O projeto chama o perfil de `desktop`. Os cenários mobile ajustam o viewport e, quando necessário, o toque no próprio arquivo. Isso testa a apresentação no Chromium com dimensões de celular, não substitui um teste em aparelho físico ou em Safari.

A configuração usa um worker para reduzir concorrência sobre o banco compartilhado. Localmente, uma falha não é repetida automaticamente. Em CI, a configuração permite uma repetição e rejeita `test.only`, para evitar publicar uma execução parcial por engano. Esta configuração não instala, por si só, uma automação de CI.

## Como ver e explicar o resultado

Ao finalizar, o terminal informa quantos testes passaram, falharam ou foram ignorados. Uma falha deve produzir um código de saída diferente de zero. Um teste ignorado não conta como funcionalidade validada.

Abra o relatório:

```bash
npm run test:report
```

No relatório, escolha um cenário para ver ações, mensagens e duração. Em falhas, a configuração preserva captura de tela, vídeo e trace. O trace permite examinar a sequência de ações, o DOM e as requisições para localizar a causa. Esses arquivos podem conter dados de teste digitados no navegador e não devem receber credenciais reais.

As saídas ficam dentro da pasta do Playwright:

```text
tests/playwright/results/
  report/                 relatório HTML da última execução
  artifacts/              traces, vídeos e capturas de falhas
  screenshots/            capturas adicionais dos cenários
  history/                relatórios e artefatos antigos preservados
  browser-api.log         inicialização e logs do backend
  browser-frontend.log    inicialização e logs do Angular
  browser-maps.log        logs do servidor de mapas local
  browser-media/          arquivos de imagem do ambiente isolado
```

O relatório e os artefatos do Playwright correspondem à última execução; copie uma execução importante antes de rodar outra. Logs, fotos e capturas ficam dentro de `tests/playwright/results`. Toda essa pasta está fora do Git. Os arquivos de imagens compartilhados com os dados de demonstração continuam em `data/demo-regional/images`.

## Roteiro de demonstração ao professor

1. Mostre `tests/playwright/playwright.config.ts` e suas três entradas de `webServer`. Abra `playwright.base.config.ts` para explicar navegador, timeout, worker e evidências de falha.
2. Abra `tests/playwright/e2e/workflows.spec.ts`. Mostre `test`, a fixture `page`, os localizadores `getByRole`, as ações `fill`/`click` e as verificações com `expect`.
3. Execute `npm run test:e2e:demo`. O Playwright prepara o Angular e o backend automaticamente por meio de `webServer`.
4. Mostre o navegador realizando as ações e o resumo no terminal.
5. Execute `npm run test:report` e abra um cenário. Explique que um fluxo integrado exercita o backend real de testes, enquanto outros cenários simulam erros HTTP intencionalmente.

## Gravar cliques para criar um cenário

Na raiz, execute:

```bash
npm run test:e2e:record:running
```

O Playwright inicia automaticamente o Angular e o backend com banco em memória, reaproveitando o `webServer` dos testes. Na gravação, o frontend gera seu `config.js` pelo script normal da aplicação e utiliza o Geoapify real. Configure `GEOAPIFY_API_KEY` no `.env` da raiz ou no ambiente; a chave não deve ser versionada. A sessão abre o KHKI em `http://127.0.0.1:4202`, aguarda a busca e o mapa e chama `page.pause()` para abrir os controles do Inspector. Não é necessário iniciar a aplicação manualmente.

No Inspector, ative **Record**, interaja com a aplicação e adicione verificações de texto ou visibilidade. Copie o código gerado e salve em um arquivo `.spec.ts` dentro de `tests/playwright/e2e`. Antes de clicar em **Resume**, copie o código: essa ação conclui a sessão e o Playwright encerra os serviços isolados. `Ctrl+C` também encerra a sessão. O modo de gravação não possui limite de duração e não é executado por `npm test`.

Este modo utiliza o Inspector com `page.pause()`, em vez da CLI `codegen`, para reaproveitar o `webServer`. Ele não recebe URL nem `--output` de geração de código. A opção `--output` da CLI de testes define uma pasta de artefatos, não um arquivo de teste.

Para usar o `codegen` diretamente, com uma aplicação que você já iniciou, há um comando separado:

```bash
npm run test:e2e:codegen -- http://127.0.0.1:4200 --output=e2e/meu-fluxo.spec.ts
```

Esse comando exige uma URL que já esteja respondendo. O caminho do arquivo é relativo a `tests/playwright`. Informar uma URL indisponível faz o `codegen` encerrar com erro de conexão.

A gravação automática utiliza dados e imagens do ambiente isolado. Crie uma conta de teste pela própria interface para gravar ações protegidas. Os dados do banco em memória desaparecem ao encerrar a sessão. Mapas, endereços e rotas consultam o Geoapify real, dependem de conexão e consomem a quota da chave. O servidor local de mapas simulados não inicia nesse modo. Os testes automatizados continuam utilizando suas próprias simulações.

No modo `codegen`, a gravação usa o backend conectado à página aberta e pode criar ou modificar dados nesse ambiente. Use contas e dados de teste e evite produção. Revise senhas, seletores, dados fixos e verificações antes de salvar. Troque a URL fixa em `page.goto` por `page.goto('/')` para respeitar o `baseURL` da configuração. O código copiado ou gravado não inclui automaticamente as simulações de rede usadas durante a sessão; configure-as no novo cenário conforme os exemplos existentes.

Prefira `getByRole` e `getByLabel` a seletores frágeis de CSS. Use as esperas automáticas do Playwright e `expect`, evitando pausas fixas com `waitForTimeout`. Dê a cada cenário um nome que descreva o comportamento esperado e mantenha-o independente dos dados criados por outro teste.
