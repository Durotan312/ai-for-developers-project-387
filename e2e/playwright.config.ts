import { defineConfig } from '@playwright/test'

const port = Number(process.env.E2E_PORT ?? 4173)

export default defineConfig({
  testDir: '.',
  outputDir: './test-results',
  fullyParallel: false,
  workers: 1,
  forbidOnly: Boolean(process.env.CI),
  retries: 0,
  reporter: 'list',
  use: {
    baseURL: `http://127.0.0.1:${port}`,
    // Установленный Chrome: не нужно скачивать браузеры Playwright ни локально, ни в CI.
    channel: 'chrome',
    locale: 'ru-RU',
    // Для проверки версии PR трассировка пишется и при успешном прогоне.
    trace: process.env.E2E_TRACE === 'on' ? 'on' : 'retain-on-failure',
  },
  webServer: {
    // Настоящий сервер с собранным интерфейсом, без подмены ответов API.
    command: 'npm run build && npm run start --workspace backend',
    cwd: '..',
    url: `http://127.0.0.1:${port}/api/health`,
    env: { PORT: String(port), HOST: '127.0.0.1', NODE_ENV: 'production' },
    reuseExistingServer: false,
    timeout: 120_000,
  },
})
