import { formatDate } from '../domain/date-format.ts';
import { parseDateTime } from '../domain/reminder.ts';
import { remindersOf } from '../markdown/reminders.ts';
import { m } from '../paraglide/messages.js';
import { platform } from '../platform/registry.ts';
import { notices } from './notices.svelte.ts';
import { dateStyle, settings, updateSettings } from './settings.svelte.ts';

/** How often the running app looks for what became due. */
export const REMINDER_INTERVAL = 15_000;

function explainBlocked() {
	notices.offer('reminders', platform().texts.remindersBlocked(), {
		refuse: { label: m['reminders.never_show'](), onClick: stopOffering }
	});
}

/** The settings remain the place to turn notifications on. */
const stopOffering = () => updateSettings({ notifications: false, offerNotifications: false });

async function turnOn() {
	try {
		if (await platform().notifications.enable()) updateSettings({ notifications: true });
		else if (platform().notifications.permission() === 'denied') explainBlocked();
	} catch (error) {
		notices.error(m['errors.notifications'](), error);
	}
}

/**
 * For a due date being set: without notifications Memo would say nothing about it. What it returns
 * is to be called at every change of that date, and asks once.
 */
export function notificationOffer() {
	let offered = false;
	return (remindAt: string | null) => {
		const { notifications } = platform();
		if (offered || !remindAt || parseDateTime(remindAt) <= new Date()) return;
		if (!notifications.supported()) return;
		const permission = notifications.permission();
		if (settings.notifications ? permission === 'granted' : !settings.offerNotifications) return;
		offered = true;
		if (permission === 'denied') return explainBlocked();
		notices.offer('reminders', m['reminders.off'](), {
			accept: { label: m['reminders.turn_on'](), onClick: () => void turnOn() },
			refuse: { label: m['reminders.never_ask'](), onClick: stopOffering }
		});
	};
}

async function announce() {
	const { notifications, notes } = platform();
	try {
		if (!settings.notifications) return await notifications.announce([]);
		// What is planned ahead is read at the time it is due, and “tomorrow” would be wrong then.
		const formatTime = (due: Date) =>
			formatDate(due, dateStyle(), { withTime: true, now: notifications.ahead ? due : undefined });
		await notifications.announce(remindersOf((await notes.list()).notes, formatTime));
	} catch (error) {
		// Due dates still show in the app; a message every few seconds would only be in the way.
		console.warn('Cannot announce what is due', error);
	}
}

/** One at a time, or what an earlier call read from the notes could be planned after a later one. */
let queue = Promise.resolve();

/** Notifies about what is due, or takes back what was planned when the user does not want it. */
export const announceDue = () => (queue = queue.then(announce));

let soon: ReturnType<typeof setTimeout> | undefined;

/**
 * For platforms that plan ahead, when notes have changed: the app may be closed before it looks
 * again by itself. Changes come in bursts, and only the last one counts.
 */
export function announceSoon() {
	clearTimeout(soon);
	// On the way to the background there may be no later.
	if (document.visibilityState === 'hidden') void announceDue();
	else soon = setTimeout(() => void announceDue(), 500);
}
