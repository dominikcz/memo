import { execSync } from 'node:child_process';
import { createReadStream } from 'node:fs';
import { defineConfig } from 'vitest/config';
import type { Plugin } from 'vite';
import { paraglideVitePlugin } from '@inlang/paraglide-js';
import adapter from '@sveltejs/adapter-static';
import { sveltekit } from '@sveltejs/kit/vite';
import { APP_BUILD, BASE_PATH } from './base-path.js';
import { licenses } from './licenses.ts';
import packageInfo from './package.json' with { type: 'json' };
import { withServerRules } from './server-rules.ts';

/**
 * The name of the one page of the site, which answers every address. A server with rules takes
 * any name; GitHub Pages has no rules and shows `404.html`, so its workflow sets that.
 */
const FALLBACK = process.env.SPA_FALLBACK || '200.html';

/** `vite preview` serves SvelteKit's output, which lacks the adapter's fallback page. */
const previewFallback: Plugin = {
	name: 'preview-fallback',
	configurePreviewServer(server) {
		server.middlewares.use(`${BASE_PATH}/${FALLBACK}`, (_request, response) => {
			response.setHeader('Content-Type', 'text/html');
			createReadStream(`build/${FALLBACK}`).pipe(response);
		});
	}
};

/**
 * The version shown in the settings: the one from `package.json`, and in a build also the
 * commit it was made from. SvelteKit's own `version` stays unique per build, because the
 * service worker names its cache after it.
 */
const appVersion: Plugin = {
	name: 'app-version',
	config(_config, { command }) {
		let version = `v${packageInfo.version}`;
		if (command === 'build') {
			try {
				const hash = execSync('git rev-parse --short HEAD', { encoding: 'utf8' }).trim();
				version += `@${hash}`;
			} catch {
				console.warn('No git commit found, the app version is shown without a hash.');
			}
		}
		return { define: { __APP_VERSION__: JSON.stringify(version) } };
	}
};

/** The site, with the rules for its server. */
const site = {
	// The fallback serves routes with ids that cannot be generated at build time.
	adapter: withServerRules(adapter({ pages: 'build', fallback: FALLBACK }), 'build', {
		base: BASE_PATH,
		fallback: FALLBACK,
		files: '_app'
	}),
	paths: { base: BASE_PATH } as const
};

/** `vite build --mode app`: the same for the phone app, where the files are at hand anyway. */
const phoneApp = {
	adapter: adapter({ pages: APP_BUILD, fallback: 'index.html' }),
	serviceWorker: { register: false }
};

export default defineConfig(({ mode }) => ({
	// For the service worker, which keeps this page for offline use.
	define: { __SPA_FALLBACK__: JSON.stringify(FALLBACK) },
	plugins: [
		paraglideVitePlugin({ project: './project.inlang' }),
		appVersion,
		previewFallback,
		licenses({ android: mode === 'app' }),
		sveltekit({
			compilerOptions: {
				// Force runes mode for the project, except for libraries. Can be removed in svelte 6.
				runes: ({ filename }) =>
					filename.split(/[/\\]/).includes('node_modules') ? undefined : true
			},
			...(mode === 'app' ? phoneApp : site)
		})
	],
	// The editor is loaded lazily; without this, dev would reload the page on the first visit.
	optimizeDeps: {
		entries: ['src/routes/**/*.svelte', 'src/lib/**/*.{svelte,ts}', '!**/*.{spec,d}.ts']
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
}));
