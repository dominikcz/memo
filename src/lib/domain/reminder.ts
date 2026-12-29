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

export function formatDateTime(value: string): string {
	const [date, time] = value.split(' ');
	const [y, m, d] = date.split('-').map(Number);
	const day = new Date(y, m - 1, d).toLocaleDateString('en-GB', {
		day: 'numeric',
		month: 'short',
		year: y === new Date().getFullYear() ? undefined : 'numeric'
	});
	return `${day}, ${time}`;
}
