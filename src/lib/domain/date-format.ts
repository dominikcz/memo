/** How dates are shown on cards and tasks; the choice is a user setting. */
export const DATE_FORMATS = ['system', 'long', 'short', 'relative', 'iso', 'custom'] as const;

export type DateFormat = (typeof DATE_FORMATS)[number];

export interface DateStyle {
	format: DateFormat;
	/** Used by the `custom` format. */
	pattern: string;
	/** The language of the app; only the `system` format follows the device instead. */
	locale: string;
}

export const DEFAULT_PATTERN = 'dd.MM.yyyy HH:mm';

const pad = (n: number) => String(n).padStart(2, '0');
const clock = (date: Date) => `${pad(date.getHours())}:${pad(date.getMinutes())}`;
/** The local day, also for names of files: `toISOString` would give the day in Greenwich. */
export const isoDay = (date: Date) =>
	`${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
/** The name of the month as it stands next to a day: “31 grudnia”, not “31 grudzień”. */
const monthOfDay = (date: Date, locale: string) =>
	new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'long' })
		.formatToParts(date)
		.find((part) => part.type === 'month')!.value;

const TOKEN = /'([^']*)'|yyyy|yy|MMMM|MMM|MM|M|dddd|ddd|dd|d|HH|H|mm/g;

function fromPattern(date: Date, pattern: string, locale: string): string {
	const name = (options: Intl.DateTimeFormatOptions) => date.toLocaleDateString(locale, options);
	const hasDay = pattern.match(TOKEN)?.some((token) => token === 'd' || token === 'dd');
	return pattern.replace(TOKEN, (token, literal?: string) => {
		switch (token) {
			case 'yyyy':
				return String(date.getFullYear());
			case 'yy':
				return pad(date.getFullYear() % 100);
			case 'MMMM':
				return hasDay ? monthOfDay(date, locale) : name({ month: 'long' });
			case 'MMM':
				return name({ month: 'short' });
			case 'MM':
				return pad(date.getMonth() + 1);
			case 'M':
				return String(date.getMonth() + 1);
			case 'dddd':
				return name({ weekday: 'long' });
			case 'ddd':
				return name({ weekday: 'short' });
			case 'dd':
				return pad(date.getDate());
			case 'd':
				return String(date.getDate());
			case 'HH':
				return pad(date.getHours());
			case 'H':
				return String(date.getHours());
			case 'mm':
				return pad(date.getMinutes());
			default:
				return literal ?? token;
		}
	});
}

const DAY = 24 * 60 * 60 * 1000;
const startOfDay = (date: Date) => new Date(date.getFullYear(), date.getMonth(), date.getDate());

/** “today”, “3 days ago”, “last week”, “in 2 months”. */
function relative(date: Date, now: Date, locale: string): string {
	const format = new Intl.RelativeTimeFormat(locale, { numeric: 'auto' });
	// Rounding hides the hour lost or gained when the clocks change.
	const days = Math.round((startOfDay(date).getTime() - startOfDay(now).getTime()) / DAY);
	if (Math.abs(days) < 7) return format.format(days, 'day');
	const months = (date.getFullYear() - now.getFullYear()) * 12 + date.getMonth() - now.getMonth();
	if (Math.abs(days) < 30 || months === 0) return format.format(Math.trunc(days / 7), 'week');
	if (Math.abs(months) < 12) return format.format(months, 'month');
	return format.format(Math.trunc(months / 12), 'year');
}

/** `withTime` adds the hour, for due dates. */
export function formatDate(
	date: Date,
	{ format, pattern, locale }: DateStyle,
	{ withTime = false, now = new Date() } = {}
): string {
	const time = withTime ? `, ${date.toLocaleTimeString(locale, { timeStyle: 'short' })}` : '';
	const day = (options: Intl.DateTimeFormatOptions) => date.toLocaleDateString(locale, options);
	const otherYear = date.getFullYear() !== now.getFullYear();
	switch (format) {
		case 'system':
			return new Intl.DateTimeFormat(undefined, {
				dateStyle: 'medium',
				timeStyle: withTime ? 'short' : undefined
			}).format(date);
		case 'long':
			return day({ weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) + time;
		case 'short':
			return (
				day({
					weekday: 'short',
					day: '2-digit',
					month: '2-digit',
					year: otherYear ? 'numeric' : undefined
				}) + time
			);
		case 'relative':
			return relative(date, now, locale) + time;
		case 'iso':
			return withTime ? `${isoDay(date)} ${clock(date)}` : isoDay(date);
		case 'custom': {
			const text = fromPattern(date, pattern.trim() || DEFAULT_PATTERN, locale);
			// A due date needs its hour even when the pattern has none.
			const hasHour = /H|mm/.test((pattern.trim() || DEFAULT_PATTERN).replace(/'[^']*'/g, ''));
			return withTime && !hasHour ? `${text} ${clock(date)}` : text;
		}
	}
}
