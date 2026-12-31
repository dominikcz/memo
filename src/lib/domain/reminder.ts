import { isValidDateTime } from './note.ts';

export const REMINDER_PREFIX = '[remind:';

export const REMINDER_MARKER = /\[remind:(\d{4}-\d{2}-\d{2})[ T](\d{2}:\d{2})\]/g;

export const formatReminderMarker = (value: string) => `${REMINDER_PREFIX}${value}]`;

/** Strips valid due date markers; invalid ones stay as plain text. */
export function extractReminder(text: string): { text: string; remindAt: string | null } {
	let remindAt: string | null = null;
	const rest = text.replace(REMINDER_MARKER, (marker, date: string, time: string) => {
		const value = `${date} ${time}`;
		if (!isValidDateTime(value)) return marker;
		remindAt ??= value;
		return '';
	});
	return { text: rest, remindAt };
}

export const toInputValue = (remindAt: string | null) => remindAt?.replace(' ', 'T') ?? '';

export function fromInputValue(value: string): string | null {
	const normalized = value.replace('T', ' ').slice(0, 16);
	return isValidDateTime(normalized) ? normalized : null;
}

/** The local time written as `YYYY-MM-DD HH:mm` of a reminder. */
export function parseDateTime(value: string): Date {
	const [y, m, d, h, min] = value.split(/[- :]/).map(Number);
	return new Date(y, m - 1, d, h, min);
}

/**
 * When a task was done, kept in Markdown so that done tasks can be listed in that order.
 * The format sorts as text.
 */
export const DONE_MARKER = /\[done:(\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}\.\d{3})\]/g;

export const formatDoneMarker = (value: string) => `[done:${value}]`;

export function formatDoneAt(date: Date): string {
	const pad = (n: number, width = 2) => String(n).padStart(width, '0');
	const day = `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
	const time = `${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
	return `${day} ${time}.${pad(date.getMilliseconds(), 3)}`;
}

/** The next full hour, offered where no date is set yet: a picker opens with it selected. */
export const suggestedDue = (now = new Date()) => {
	const due = new Date(now);
	due.setHours(due.getHours() + 1, 0, 0, 0);
	return formatDoneAt(due).slice(0, 16);
};

export function extractDoneAt(text: string): { text: string; doneAt: string | null } {
	let doneAt: string | null = null;
	const rest = text.replace(DONE_MARKER, (_marker, value: string) => {
		doneAt ??= value;
		return '';
	});
	return { text: rest, doneAt };
}

/** The text without any technical marker. */
export const stripMarkers = (text: string) => extractDoneAt(extractReminder(text).text).text;
