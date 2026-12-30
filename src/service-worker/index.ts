import { dev, version } from '$app/env';
import { assets, immutable, prerendered } from '$app/manifest';
import { resolve } from '$app/paths';
import { self } from '$app/service-worker';

// Other apps may share the origin. The colon keeps names like `dominikcz/memo-other` out.
const CACHE_PREFIX = 'dominikcz/memo:';
const CACHE = `${CACHE_PREFIX}${version}`;
/** The fallback page serves addresses created in the browser, e.g. `/note/[id]`. */
const FALLBACK = new URL('200.html', self.location.href).pathname;

// In development there are no build files, so the service worker caches nothing.
const PRECACHE = dev
	? []
	: [
			...immutable.map((asset) => resolve(asset.path)),
			...assets.map((asset) => resolve(asset.path)),
			...prerendered.map((page) => resolve(page.path)),
			FALLBACK
		];

self.addEventListener('install', (event) => {
	event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(PRECACHE)));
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

	event.respondWith(
		(async () => {
			const cache = await caches.open(CACHE);
			const cached = await cache.match(url.pathname);
			if (cached) return cached;
			if (request.mode !== 'navigate') return fetch(request);
			try {
				return await fetch(request);
			} catch (error) {
				const fallback = await cache.match(FALLBACK);
				if (fallback) return fallback;
				throw error;
			}
		})()
	);
});
