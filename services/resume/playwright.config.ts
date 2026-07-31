import { defineConfig, devices } from '@playwright/test';

/** Dedicated port so the ui tier never collides with a dev server or the full tier's forward. */
const E2E_PORT = 4311;

export default defineConfig({
	testDir: 'e2e',
	testMatch: '**/*.e2e.ts',
	timeout: 30_000,
	forbidOnly: !!process.env.CI,
	retries: process.env.CI ? 1 : 0,
	reporter: process.env.CI ? [['github'], ['html', { open: 'never' }]] : [['list']],
	use: {
		baseURL: `http://localhost:${E2E_PORT}`,
		trace: 'on-first-retry',
	},
	projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
	// No API to mock: the resume reads /data/<locale>/*.json out of public/, which vite serves.
	webServer: {
		command: `bunx vite --port ${E2E_PORT} --strictPort`,
		url: `http://localhost:${E2E_PORT}`,
		reuseExistingServer: !process.env.CI,
		timeout: 60_000,
	},
});
