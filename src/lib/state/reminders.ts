import { formatDate } from '../domain/date-format.ts';
import { remindersOf } from '../markdown/reminders.ts';
import { platform } from '../platform/registry.ts';
import { dateStyle, settings } from './settings.svelte.ts';

/** How often the running app looks for what became due. */
export const REMINDER_INTERVAL = 15_000;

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
