import { defineConfig, devices } from '@playwright/test';
import { URL_SITE } from './ambiente/portas.js';

/**
 * Jornadas críticas (T13.1) em telemóvel (360 px) e desktop, contra a API com a base em
 * memória e o site da build (ambiente/arrancar.js).
 */
export default defineConfig({
  testDir: './testes',
  timeout: 60_000,
  expect: { timeout: 10_000 },
  fullyParallel: false,
  workers: 2,
  forbidOnly: Boolean(process.env.CI),
  retries: 0,
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: URL_SITE,
    locale: 'pt-PT',
    timezoneId: 'Africa/Luanda',
    // O service worker guardaria respostas entre testes: os testes da PWA são os do F12.
    serviceWorkers: 'block',
    trace: 'off',
    screenshot: 'only-on-failure',
  },
  projects: [
    {
      name: 'telemovel',
      use: {
        ...devices['Galaxy S9+'],
        viewport: { width: 360, height: 740 },
        browserName: 'chromium',
      },
    },
    {
      name: 'desktop',
      use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 800 } },
    },
  ],
  webServer: {
    command: 'node ambiente/arrancar.js',
    url: URL_SITE,
    timeout: 180_000,
    reuseExistingServer: false,
    stdout: 'pipe',
    stderr: 'pipe',
  },
});
