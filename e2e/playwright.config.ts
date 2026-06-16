// Playwright E2E for resume — loads the static portfolio SPA against a real,
// deployed instance. `just e2e` builds the image, runs it on an ephemeral kind
// cluster, and port-forwards it to 127.0.0.1:8080. There is no backend, db, or
// auth: the suite just confirms the site is built and served.
import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
	testDir: './tests',
	timeout: 30_000,
	retries: process.env.CI ? 1 : 0,
	use: {
		baseURL: 'http://127.0.0.1:8080',
		trace: 'on-first-retry',
	},
	projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
});
