/**
 * Notifications planned ahead with the alarms of the system, which shows them whether the app is
 * running or not. Each call compares what is planned with what should be.
 */
import { LocalNotifications, type PermissionStatus } from '@capacitor/local-notifications';
import { m } from '../../paraglide/messages.js';
import type { Notifications, Reminder } from '../types.ts';

const CHANNEL = 'reminders';

/** Android allows an app 500 alarms; those further away are planned once there is room. */
const LIMIT = 200;

interface Extra {
	noteId?: string;
	at?: number;
}

/**
 * A notification is known by a number. Made of everything it shows, so a changed one is another
 * one, and the same one is not planned again (FNV-1a).
 */
function idOf({ key, at, title, body }: Reminder): number {
	let hash = 0x811c9dc5;
	for (const char of `${key}\n${at}\n${title}\n${body}`) {
		hash = Math.imul(hash ^ char.codePointAt(0)!, 0x01000193);
	}
	// Positive, and within the range of a Java `int`.
	return hash >>> 1;
}

const permissionOf = ({ display }: PermissionStatus): ReturnType<Notifications['permission']> =>
	display === 'granted' || display === 'denied' ? display : 'default';

const show = (id: number, title: string, body: string, extra: Extra = {}) => ({
	id,
	title,
	body,
	// Without it only the first line is shown.
	largeBody: body,
	channelId: CHANNEL,
	extra
});

export async function nativeNotifications(): Promise<Notifications> {
	const readPermission = async () => permissionOf(await LocalNotifications.checkPermissions());
	let permission = await readPermission();
	// It can be changed in the settings of the phone at any time.
	document.addEventListener('visibilitychange', () => {
		if (document.visibilityState !== 'visible') return;
		void readPermission().then((current) => (permission = current));
	});

	/**
	 * Android drops the alarms of an app that was stopped by force, and the plugin still lists them,
	 * so after each start everything is planned once more.
	 */
	let started = false;

	/** Its name is shown in the settings of the phone, so it follows the language of the app. */
	const openChannel = () =>
		LocalNotifications.createChannel({
			id: CHANNEL,
			name: m['settings.section.reminders'](),
			importance: 4
		});

	return {
		ahead: true,
		supported: () => true,
		permission: () => permission,
		async enable() {
			permission = permissionOf(await LocalNotifications.requestPermissions());
			if (permission !== 'granted') return false;
			await openChannel();
			await LocalNotifications.schedule({
				notifications: [show(0, m['reminders.on_title'](), m['reminders.on_text']())]
			});
			return true;
		},
		async announce(reminders) {
			const now = Date.now();
			const planned = new Map(
				reminders
					.filter(({ at }) => at > now)
					.sort((a, b) => a.at - b.at)
					.slice(0, LIMIT)
					.map((reminder) => [idOf(reminder), reminder])
			);
			const { notifications } = await LocalNotifications.getPending();
			// Those already shown are listed too; they stay until the user has seen them.
			const waiting = notifications.filter(({ extra }) => ((extra as Extra)?.at ?? 0) > now);
			const obsolete = waiting.filter(({ id }) => !planned.has(id)).map(({ id }) => ({ id }));
			if (obsolete.length) await LocalNotifications.cancel({ notifications: obsolete });

			if (started) for (const { id } of waiting) planned.delete(id);
			if (!planned.size || permission !== 'granted') return;
			await openChannel();
			await LocalNotifications.schedule({
				notifications: [...planned].map(([id, { noteId, at, title, body }]) => ({
					...show(id, title, body, { noteId, at }),
					schedule: { at: new Date(at), allowWhileIdle: true }
				}))
			});
			started = true;
		},
		watchOpen(onopen) {
			const listener = LocalNotifications.addListener(
				'localNotificationActionPerformed',
				({ notification }) => {
					const { noteId } = (notification.extra ?? {}) as Extra;
					if (noteId) onopen(noteId);
				}
			);
			return () => void listener.then((handle) => handle.remove());
		}
	};
}
