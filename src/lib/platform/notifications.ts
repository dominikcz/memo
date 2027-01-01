/**
 * System notifications of the browser. A web app cannot plan them ahead without a push server,
 * so what becomes due is shown while the app is running, and what was missed when it runs again.
 */
import { asset } from '$app/paths';
import { m } from '../paraglide/messages.js';
import type { Notifications } from './types.ts';

/** Everything due up to this time has been shown; shared by the tabs. */
const SHOWN_UNTIL = 'dominikcz/memo:notified-until';

// Through the service worker, because Android does not let a page show a notification itself.
async function show(title: string, options: NotificationOptions) {
	const registration = await navigator.serviceWorker.ready;
	await registration.showNotification(title, { icon: asset('icon-192.png'), ...options });
}

const supported = () => 'Notification' in window && 'serviceWorker' in navigator;

export const webNotifications: Notifications = {
	ahead: false,
	supported,
	permission: () => (supported() ? Notification.permission : 'denied'),
	async enable() {
		if (!supported() || (await Notification.requestPermission()) !== 'granted') return false;
		localStorage.setItem(SHOWN_UNTIL, String(Date.now()));
		await show(m['reminders.on_title'](), {
			body: m['reminders.on_text'](),
			tag: 'memo'
		});
		return true;
	},
	async announce(reminders) {
		if (!supported() || Notification.permission !== 'granted') return;
		const now = Date.now();
		const since = Number(localStorage.getItem(SHOWN_UNTIL) ?? now);
		for (const { key, noteId, at, title, body } of reminders) {
			if (at > since && at <= now) await show(title, { body, tag: key, data: { noteId } });
		}
		// Only now, so that what could not be shown is tried again; the tag prevents duplicates.
		localStorage.setItem(SHOWN_UNTIL, String(now));
	},
	watchOpen(onopen) {
		const container = navigator.serviceWorker;
		if (!container) return () => {};
		const listen = ({ data }: MessageEvent<{ type?: string; noteId?: string } | null>) => {
			if (data?.type === 'open-note' && data.noteId) onopen(data.noteId);
		};
		container.addEventListener('message', listen);
		container.startMessages();
		return () => container.removeEventListener('message', listen);
	}
};
