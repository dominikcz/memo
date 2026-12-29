import { createReadStream } from 'node:fs';
import { defineConfig } from 'vitest/config';
import type { Plugin } from 'vite';
import adapter from '@sveltejs/adapter-static';
import { sveltekit } from '@sveltejs/kit/vite';
import { BASE_PATH } from './base-path.js';

/** `vite preview` serves SvelteKit's output, which lacks the adapter's fallback page. */
const previewFallback: Plugin = {
	name: 'preview-fallback',
	configurePreviewServer(server) {
		server.middlewares.use(`${BASE_PATH}/200.html`, (_request, response) => {
			response.setHeader('Content-Type', 'text/html');
			createReadStream('build/200.html').pipe(response);
		});
	}
};

export default defineConfig({
	plugins: [
		previewFallback,
		sveltekit({
			compilerOptions: {
				// Force runes mode for the project, except for libraries. Can be removed in svelte 6.
				runes: ({ filename }) =>
					filename.split(/[/\\]/).includes('node_modules') ? undefined : true
			},
			// The fallback serves routes with ids that cannot be generated at build time.
			adapter: adapter({ fallback: '200.html' }),
			paths: { base: BASE_PATH }
		})
	],
	// The editor is loaded lazily; without this, dev would reload the page on the first visit.
	optimizeDeps: {
		entries: ['src/routes/**/*.svelte', 'src/lib/**/*.{svelte,ts}', '!**/*.spec.ts']
	},
	test: {
		expect: { requireAssertions: true },
		projects: [
			{
				extends: './vite.config.ts',
				test: {
					name: 'server',
					environment: 'node',
					include: ['src/**/*.{test,spec}.{js,ts}'],
					exclude: ['src/**/*.svelte.{test,spec}.{js,ts}']
				}
			}
		]
	}
});
