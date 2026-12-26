import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: 'tests',
  timeout: 720_000,
  expect: { timeout: 30_000 },
  // Testnet is shared and sometimes busy, so one more try is fair. Each try uses a new wallet.
  retries: process.env.CI ? 1 : 0,
  workers: 1,
  reporter: 'list',
  use: {
    ...devices['Desktop Chrome'], viewport: { width: 1280, height: 860 }, baseURL: 'http://localhost:4173', actionTimeout: 30_000,
    launchOptions: { args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'], ...(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {}) },
  },
});
