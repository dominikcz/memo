import { formatDate } from '../domain/date-format.ts';
import { parseDateTime } from '../domain/reminder.ts';
import { remindersOf } from '../markdown/reminders.ts';
import { platform } from '../platform/registry.ts';
import { notices } from './notices.svelte.ts';
import { dateStyle, settings, updateSettings } from './settings.svelte.ts';

/** How often the running app looks for what became due. */
export const REMINDER_INTERVAL = 15_000;

let offered = false;

function explainBlocked() {
	notices.offer(
		'reminders',
		'Notifications are blocked, so Memo will not remind you. Allow them for this site in your browser, then turn them on in Settings, under Reminders.'
	);
}

async function turnOn() {
	try {
		if (await platform().notifications.enable()) updateSettings({ notifications: true });
		else if (platform().notifications.permission() === 'denied') explainBlocked();
	} catch (error) {
		notices.error('Cannot show notifications', error);
	}
}

/**
 * To be called when a due date is set: without notifications Memo would say nothing about it. Asks
 * once, not to nag someone who does not want them.
 */
export function offerNotifications(remindAt: string | null) {
	const { notifications } = platform();
	if (offered || !remindAt || parseDateTime(remindAt) <= new Date()) return;
	if (!notifications.supported()) return;
	const permission = notifications.permission();
	if (settings.notifications && permission === 'granted') return;
	offered = true;
	if (permission === 'denied') return explainBlocked();
	notices.offer('reminders', 'Notifications are off. Should Memo notify you when this is due?', {
		label: 'Turn on',
		onClick: () => void turnOn()
	});
}

/** Shows notifications about what became due, if the user asked for them. */
export async function announceDue() {
	if (!settings.notifications) return;
	try {
		const { notes } = await platform().notes.list();
		await platform().notifications.announce(
			remindersOf(notes, (due) => formatDate(due, dateStyle(), { withTime: true }))
		);
	} catch (error) {
		// Due dates still show in the app; a message every few seconds would only be in the way.
		console.warn('Cannot announce what is due', error);
	}
}
