import { defineConfig, devices } from '@playwright/test';
import { BASE_PATH } from './base-path.js';

export default defineConfig({
	testDir: 'e2e',
	fullyParallel: true,
	reporter: 'list',
	// Tests run against the production build, so the service worker is active. A port other than the
	// default `vite preview` one to avoid clashing with other projects.
	webServer: {
		command: 'npm run build && npm run preview -- --port 4319 --strictPort',
		port: 4319,
		timeout: 180_000
	},
	// Test addresses are relative (`./`, `note`) because ones starting with `/` would skip the subdirectory.
	use: {
		baseURL: `http://localhost:4319${BASE_PATH}/`,
		locale: 'en-GB',
		trace: 'retain-on-failure'
	},
	projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }]
});
