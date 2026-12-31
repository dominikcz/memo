import { defineConfig, devices } from '@playwright/test';
import { BASE_PATH } from './base-path.js';

// Neither the default `vite preview` port nor one used by sibling projects.
const PORT = 4327;
const ORIGIN = `http://localhost:${PORT}`;

export default defineConfig({
	testDir: 'e2e',
	fullyParallel: true,
	reporter: 'list',
	// Tests run against the production build, so the service worker is active.
	webServer: {
		// The app alone: the tests do not need the documentation, which `build` adds.
		command: `npx vite build && npm run preview -- --port ${PORT} --strictPort`,
		port: PORT,
		timeout: 180_000
	},
	// Test addresses are relative (`./`, `note`) because ones starting with `/` would skip the subdirectory.
	use: {
		baseURL: `${ORIGIN}${BASE_PATH}/`,
		locale: 'en-GB',
		trace: 'retain-on-failure',
		// Tests start past the first-run screen; `home.spec.ts` covers the screen itself.
		storageState: {
			cookies: [],
			origins: [
				{
					origin: ORIGIN,
					localStorage: [
						{ name: 'dominikcz/memo:settings', value: JSON.stringify({ onboarded: true }) }
					]
				}
			]
		}
	},
	projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }]
});
