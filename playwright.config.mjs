import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './tests',
  testMatch: /browser\.spec\.mjs$/,
  timeout: 60_000,
  use: {
    baseURL: process.env.SHOWCASE_URL ?? 'http://127.0.0.1:4182',
    channel: process.env.SHOWCASE_BROWSER,
    launchOptions: { args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }
  },
  webServer: process.env.SHOWCASE_URL ? undefined : {
    command: 'node scripts/serve.mjs',
    url: 'http://127.0.0.1:4182',
    reuseExistingServer: false
  }
});
