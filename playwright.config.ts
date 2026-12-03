import { defineConfig } from '@playwright/test';

/** Smoke test: builds are served by `vite preview` and driven headless. */
export default defineConfig({
  testDir: 'e2e',
  timeout: 120_000,
  retries: 0,
  use: {
    baseURL: 'http://localhost:4173/tidebreak/',
    viewport: { width: 1280, height: 720 },
    launchOptions: {
      executablePath: process.env.PW_CHROMIUM ?? undefined,
      args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
    },
  },
  webServer: {
    command: 'npm run preview',
    url: 'http://localhost:4173/tidebreak/',
    reuseExistingServer: true,
    timeout: 60_000,
  },
});
