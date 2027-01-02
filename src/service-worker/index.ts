import { dev, version } from '$app/env';
import { assets, immutable } from '$app/manifest';
import { resolve } from '$app/paths';
import { self } from '$app/service-worker';
import { DOCS_DIR } from '../../base-path.js';

// Other apps may share the origin. The colon keeps names like `dominikcz/memo-other` out.
const CACHE_PREFIX = 'dominikcz/memo:';
const CACHE = `${CACHE_PREFIX}${version}`;
/** The one page of the app, for every address. Its name is defined in `vite.config.ts`. */
declare const __SPA_FALLBACK__: string;
const FALLBACK = new URL(__SPA_FALLBACK__, self.location.href).pathname;
/** The documentation is a site of its own, although it lies inside the app. */
const DOCS = new URL(DOCS_DIR, self.location.href).pathname;

// In development there are no build files, so the service worker caches nothing.
const PRECACHE = dev
	? []
	: [
			...immutable.map((asset) => resolve(asset.path)),
			...assets.map((asset) => resolve(asset.path)),
			FALLBACK
		];

self.addEventListener('install', (event) => {
	// Past the cache of the browser, which may still hold files of the previous version.
	const fresh = PRECACHE.map((path) => new Request(path, { cache: 'reload' }));
	event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(fresh)));
});

// Sent when the user agrees, so that nothing changes under a page that is in use.
self.addEventListener('message', (event) => {
	if (event.data === 'skip-waiting') void self.skipWaiting();
});

// A tapped reminder opens its note, in a window of the app that is open already if there is one.
self.addEventListener('notificationclick', (event) => {
	event.notification.close();
	const noteId = (event.notification.data as { noteId?: string } | null)?.noteId;
	event.waitUntil(
		(async () => {
			const windows = await self.clients.matchAll({ type: 'window' });
			const app = windows.find((client) => {
				const { pathname } = new URL(client.url);
				return pathname !== DOCS && !pathname.startsWith(`${DOCS}/`);
			});
			if (app) {
				await app.focus();
				if (noteId) app.postMessage({ type: 'open-note', noteId });
			} else {
				await self.clients.openWindow(resolve('/note/[[id]]', { id: noteId }));
			}
		})()
	);
});

self.addEventListener('activate', (event) => {
	event.waitUntil(
		(async () => {
			for (const key of await caches.keys()) {
				if (key.startsWith(CACHE_PREFIX) && key !== CACHE) await caches.delete(key);
			}
			await self.clients.claim();
		})()
	);
});

self.addEventListener('fetch', (event) => {
	const { request } = event;
	const url = new URL(request.url);
	if (dev || request.method !== 'GET' || url.origin !== self.location.origin) return;
	if (url.pathname === DOCS || url.pathname.startsWith(`${DOCS}/`)) return;

	event.respondWith(
		(async () => {
			const cache = await caches.open(CACHE);
			const cached = await cache.match(url.pathname);
			if (cached) return cached;
			const page = request.mode === 'navigate' ? await cache.match(FALLBACK) : undefined;
			return page ?? fetch(request);
		})()
	);
});
