import { defineConfig, devices } from '@playwright/test'

/**
 * Browser tests against a local build in sandbox mode (browser storage only,
 * never the public Supabase data). Run with `npm run test:e2e`.
 * Uses the Edge/Chrome already installed; set PW_CHANNEL=chrome to switch,
 * or PW_CHANNEL=chromium after `npx playwright install chromium`.
 */
const channel = process.env.PW_CHANNEL ?? 'msedge'

export default defineConfig({
  testDir: 'e2e',
  timeout: 30_000,
  fullyParallel: true,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL: 'http://localhost:4174/',
    channel: channel === 'chromium' ? undefined : channel,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'], channel: channel === 'chromium' ? undefined : channel } },
    { name: 'celular', use: { ...devices['Pixel 7'], channel: channel === 'chromium' ? undefined : channel } },
  ],
  webServer: {
    command: 'npx vite build --mode sandbox --outDir dist-e2e && npx vite preview --outDir dist-e2e --port 4174 --strictPort --bypass-lock',
    url: 'http://localhost:4174/',
    reuseExistingServer: false,
    timeout: 120_000,
  },
})
