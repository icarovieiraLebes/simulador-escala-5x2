import { defineConfig, devices } from '@playwright/test';

/**
 * E2E (SPEC §9): fluxo formulário → resultado → alternar domingo → copiar texto → baixar imagem,
 * no celular e no computador. Roda contra os builds de verdade:
 *   - produção   (porta 4173): sem painel de parâmetros, ?p= ignorado;
 *   - homologação (porta 4174): com painel de parâmetros.
 */
export default defineConfig({
  testDir: './e2e',
  timeout: 60_000,
  expect: { timeout: 10_000 },
  fullyParallel: true,
  reporter: [['list']],
  use: {
    baseURL: 'http://localhost:4173',
    trace: 'retain-on-failure',
    locale: 'pt-BR',
    timezoneId: 'America/Sao_Paulo',
  },
  projects: [
    {
      name: 'computador',
      use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 900 } },
    },
    {
      name: 'celular',
      // Viewport de celular no Chromium (o WebKit/iPhone pode ser adicionado no CI).
      use: { ...devices['Pixel 7'] },
    },
  ],
  webServer: [
    {
      command: 'npx vite build --outDir dist && npx vite preview --outDir dist --port 4173 --strictPort',
      port: 4173,
      reuseExistingServer: !process.env.CI,
      timeout: 120_000,
    },
    {
      command: 'npx vite build --mode homolog --outDir dist-homolog && npx vite preview --outDir dist-homolog --port 4174 --strictPort',
      port: 4174,
      reuseExistingServer: !process.env.CI,
      timeout: 120_000,
    },
  ],
});
