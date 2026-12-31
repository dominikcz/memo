/**
 * A new version of the app arrives with a new service worker, which waits while any tab uses
 * the old one. Reloading does not help, and a phone may keep a tab open for weeks, so the user
 * is offered to switch.
 */
import type { AppUpdates } from './types.ts';

const HOUR = 60 * 60 * 1000;

export const webUpdates: AppUpdates = {
	watch(onready) {
		const container = navigator.serviceWorker;
		if (!container) return () => {};
		let registration: ServiceWorkerRegistration | undefined;
		let stopped = false;
		// The first worker taking control of the page is no update.
		let controlled = !!container.controller;

		// Also in the other tabs: the files of the old version are no longer kept.
		const switched = () => {
			if (controlled) location.reload();
			controlled = true;
		};
		const offer = () => {
			const waiting = registration?.waiting;
			if (!stopped && waiting && container.controller) {
				onready(() => waiting.postMessage('skip-waiting'));
			}
		};
		const follow = () => registration?.installing?.addEventListener('statechange', offer);
		// Browsers look for a new version on their own only when a page is loaded.
		const check = () => {
			if (document.visibilityState !== 'visible') return;
			registration?.update().catch((error) => console.info('Cannot look for an update', error));
		};

		container.addEventListener('controllerchange', switched);
		document.addEventListener('visibilitychange', check);
		const timer = setInterval(check, HOUR);
		void container.ready.then((ready) => {
			if (stopped) return;
			registration = ready;
			ready.addEventListener('updatefound', follow);
			follow();
			offer();
		});

		return () => {
			stopped = true;
			container.removeEventListener('controllerchange', switched);
			document.removeEventListener('visibilitychange', check);
			registration?.removeEventListener('updatefound', follow);
			clearInterval(timer);
		};
	}
};
