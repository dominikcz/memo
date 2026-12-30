import { browser } from '$app/env';
import { accentTones, DEFAULT_ACCENT, isHexColor } from '../domain/color.ts';
import { DATE_FORMATS, DEFAULT_PATTERN, type DateFormat } from '../domain/date-format.ts';
import { NOTE_VIEWS, SORT_MODES, type NoteView, type SortMode } from '../domain/list.ts';
import { DONE_ORDERS, type DoneOrder } from '../domain/todo.ts';
import { notices } from './notices.svelte.ts';

export const THEMES = { system: 'System', light: 'Light', dark: 'Dark' } as const;
export const FONTS = { sans: 'Sans-serif', serif: 'Serif', mono: 'Monospace' } as const;
export const VIEWS = { list: 'List', grid: 'Grid' } as const;
export const COLOR_STYLES = {
	marker: 'Marker only',
	fill: 'Card filled with the color',
	tint: 'Card tinted with the color'
} as const;

export const FONT_SIZE = { min: 12, max: 40, default: 16 };
export const MAX_LABELS = { min: 0, max: 10, default: 2 };
export const MAX_TRASH_DAYS = 3650;

export interface Settings {
	theme: keyof typeof THEMES;
	font: keyof typeof FONTS;
	/** Text size of notes, on cards and in the editors, in pixels. */
	size: number;
	accent: string;
	view: keyof typeof VIEWS;
	sort: SortMode;
	/** The view the main screen starts with. */
	homeView: NoteView;
	/** Labels shown on a card before the rest is counted. */
	maxLabels: number;
	noteImages: boolean;
	todoImages: boolean;
	dateFormat: DateFormat;
	datePattern: string;
	colorStyle: keyof typeof COLOR_STYLES;
	doneOrder: DoneOrder;
	groupDone: boolean;
	useTrash: boolean;
	/** Days after which the trash is emptied, `null` = never. */
	trashDays: number | null;
	/** The number to offer again after “never” was chosen. */
	lastTrashDays: number;
	/** The first-run screen has been completed. */
	onboarded: boolean;
	/** The user agreed that dictation may use an online speech service. */
	speechConsent: boolean;
}

/** The script in `app.html` reads the same key so the theme applies before the app starts. */
// Prefixed like the database: other apps on the same origin may keep their own `memo:settings`.
const KEY = 'dominikcz/memo:settings';

const oneOf = <T extends string>(options: object, value: unknown, fallback: T): T =>
	typeof value === 'string' && value in options ? (value as T) : fallback;

const flag = (value: unknown, fallback: boolean) => (typeof value === 'boolean' ? value : fallback);

const integerIn = (value: unknown, min: number, max: number): value is number =>
	Number.isInteger(value) && (value as number) >= min && (value as number) <= max;

function load(): Settings {
	const defaults: Settings = {
		theme: 'system',
		font: 'sans',
		size: FONT_SIZE.default,
		accent: DEFAULT_ACCENT,
		view: browser && matchMedia('(min-width: 700px)').matches ? 'grid' : 'list',
		sort: 'created',
		homeView: 'notes',
		maxLabels: MAX_LABELS.default,
		noteImages: true,
		todoImages: true,
		dateFormat: 'system',
		datePattern: DEFAULT_PATTERN,
		colorStyle: 'marker',
		doneOrder: 'original',
		groupDone: false,
		useTrash: true,
		trashDays: null,
		lastTrashDays: 30,
		onboarded: false,
		speechConsent: false
	};
	if (!browser) return defaults;
	try {
		const stored = JSON.parse(localStorage.getItem(KEY) ?? '{}') as Partial<Settings>;
		const sort = SORT_MODES.includes(stored.sort!) ? stored.sort! : defaults.sort;
		return {
			theme: oneOf(THEMES, stored.theme, defaults.theme),
			font: oneOf(FONTS, stored.font, defaults.font),
			size: integerIn(stored.size, FONT_SIZE.min, FONT_SIZE.max) ? stored.size : defaults.size,
			accent: isHexColor(stored.accent) ? stored.accent : defaults.accent,
			view: oneOf(VIEWS, stored.view, defaults.view),
			sort,
			homeView: oneOf(NOTE_VIEWS, stored.homeView, defaults.homeView),
			maxLabels: integerIn(stored.maxLabels, MAX_LABELS.min, MAX_LABELS.max)
				? stored.maxLabels
				: defaults.maxLabels,
			noteImages: flag(stored.noteImages, defaults.noteImages),
			todoImages: flag(stored.todoImages, defaults.todoImages),
			dateFormat: oneOf(DATE_FORMATS, stored.dateFormat, defaults.dateFormat),
			datePattern:
				typeof stored.datePattern === 'string' ? stored.datePattern : defaults.datePattern,
			colorStyle: oneOf(COLOR_STYLES, stored.colorStyle, defaults.colorStyle),
			doneOrder: oneOf(DONE_ORDERS, stored.doneOrder, defaults.doneOrder),
			groupDone: flag(stored.groupDone, defaults.groupDone),
			useTrash: flag(stored.useTrash, defaults.useTrash),
			trashDays: integerIn(stored.trashDays, 1, MAX_TRASH_DAYS)
				? stored.trashDays
				: defaults.trashDays,
			lastTrashDays: integerIn(stored.lastTrashDays, 1, MAX_TRASH_DAYS)
				? stored.lastTrashDays
				: defaults.lastTrashDays,
			onboarded: stored.onboarded === true,
			speechConsent: stored.speechConsent === true
		};
	} catch (error) {
		notices.error('Failed to read the settings, defaults are used', error);
		return defaults;
	}
}

export const settings = $state<Settings>(load());

/** The arguments of `formatDate` chosen by the user. */
export const dateStyle = () => ({ format: settings.dateFormat, pattern: settings.datePattern });

function applyAppearance() {
	const root = document.documentElement;
	root.dataset.theme = settings.theme;
	root.dataset.font = settings.font;
	root.style.setProperty('--note-font-size', `${settings.size}px`);
	const tones = accentTones(settings.accent);
	root.style.setProperty('--accent-on-light', tones.light);
	root.style.setProperty('--accent-on-dark', tones.dark);
}

if (browser) applyAppearance();

export function updateSettings(change: Partial<Settings>) {
	Object.assign(settings, change);
	applyAppearance();
	try {
		localStorage.setItem(KEY, JSON.stringify(settings));
	} catch (error) {
		notices.error('Failed to save the settings', error);
	}
}
