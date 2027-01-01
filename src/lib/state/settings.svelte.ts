import { browser } from '$app/env';
import { accentTones, DEFAULT_ACCENT, isHexColor } from '../domain/color.ts';
import { DATE_FORMATS, DEFAULT_PATTERN, type DateFormat } from '../domain/date-format.ts';
import { NOTE_VIEWS, SORT_MODES, type NoteView, type SortMode } from '../domain/list.ts';
import { readCode } from '../domain/key-code.ts';
import { normalizeLabels } from '../domain/note.ts';
import { DEFAULT_COLORS, parsePalette, type PaletteColor } from '../domain/palette.ts';
import { DONE_ORDERS, type DoneOrder } from '../domain/todo.ts';
import { DICTATION_LANGUAGES, formatLocale, LANGUAGE_OF_APP, preferredLocale } from '../i18n.ts';
import { m } from '../paraglide/messages.js';
import { locales, overwriteGetLocale, type Locale } from '../paraglide/runtime.js';
import { platform } from '../platform/registry.ts';
import { notices } from './notices.svelte.ts';

export const THEMES = ['system', 'light', 'dark'] as const;
export const FONTS = ['sans', 'serif', 'mono'] as const;
export const VIEWS = ['list', 'grid'] as const;
/** A card has a mark of the color of its note, or is filled or tinted with it. */
export const COLOR_STYLES = ['marker', 'fill', 'tint'] as const;

export const FONT_SIZE = { min: 12, max: 40, default: 16 };
export const MAX_LABELS = { min: 0, max: 10, default: 2 };
export const MAX_TRASH_DAYS = 3650;

export interface KeyCard {
	code: string;
	/** Backups may exist that only this card opens. */
	used: boolean;
}

export interface Settings {
	language: Locale;
	/** One of `DICTATION_LANGUAGES`, or `LANGUAGE_OF_APP`. */
	dictationLanguage: string;
	theme: (typeof THEMES)[number];
	font: (typeof FONTS)[number];
	/** Text size of notes, on cards and in the editors, in pixels. */
	size: number;
	accent: string;
	view: (typeof VIEWS)[number];
	sort: SortMode;
	/** The view the main screen starts with. */
	homeView: NoteView;
	/** Labels shown on a card before the rest is counted. */
	maxLabels: number;
	/** Media of every kind on the cards; the names are from when it was images alone. */
	noteImages: boolean;
	todoImages: boolean;
	dateFormat: DateFormat;
	datePattern: string;
	colorStyle: (typeof COLOR_STYLES)[number];
	/** The colors notes can be marked with, in the order they are offered. */
	colors: PaletteColor[];
	/** Labels added in the settings; offered even while no note has them. */
	labels: string[];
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
	/** Show a system notification when something is due. */
	notifications: boolean;
	/** Mention, when a due date is set, that notifications are off. */
	offerNotifications: boolean;
	/** When everything was last backed up, `null` = never. */
	lastBackup: number | null;
	/** The first one locks encrypted backups; the others did so before. */
	keyCards: KeyCard[];
}

const oneOf = <T extends string>(options: readonly T[], value: unknown, fallback: T): T =>
	options.includes(value as T) ? (value as T) : fallback;

const flag = (value: unknown, fallback: boolean) => (typeof value === 'boolean' ? value : fallback);

const integerIn = (value: unknown, min: number, max: number): value is number =>
	Number.isInteger(value) && (value as number) >= min && (value as number) <= max;

function parseKeyCards(value: unknown): KeyCard[] | null {
	if (!Array.isArray(value)) return null;
	return value.flatMap((entry: Partial<Record<keyof KeyCard, unknown>> | null) => {
		const code = typeof entry?.code === 'string' ? readCode(entry.code) : null;
		// Better one warning too many than a card lost without any.
		return code ? [{ code, used: entry?.used !== false }] : [];
	});
}

/** Checks settings field by field; what is missing or invalid comes from `fallback`. */
export function parseSettings(stored: Partial<Settings>, fallback: Settings): Settings {
	return {
		language: oneOf(locales, stored.language, fallback.language),
		dictationLanguage: oneOf(
			[LANGUAGE_OF_APP, ...DICTATION_LANGUAGES],
			stored.dictationLanguage,
			fallback.dictationLanguage
		),
		theme: oneOf(THEMES, stored.theme, fallback.theme),
		font: oneOf(FONTS, stored.font, fallback.font),
		size: integerIn(stored.size, FONT_SIZE.min, FONT_SIZE.max) ? stored.size : fallback.size,
		accent: isHexColor(stored.accent) ? stored.accent : fallback.accent,
		view: oneOf(VIEWS, stored.view, fallback.view),
		sort: oneOf(SORT_MODES, stored.sort, fallback.sort),
		homeView: oneOf(NOTE_VIEWS, stored.homeView, fallback.homeView),
		maxLabels: integerIn(stored.maxLabels, MAX_LABELS.min, MAX_LABELS.max)
			? stored.maxLabels
			: fallback.maxLabels,
		noteImages: flag(stored.noteImages, fallback.noteImages),
		todoImages: flag(stored.todoImages, fallback.todoImages),
		dateFormat: oneOf(DATE_FORMATS, stored.dateFormat, fallback.dateFormat),
		datePattern: typeof stored.datePattern === 'string' ? stored.datePattern : fallback.datePattern,
		colorStyle: oneOf(COLOR_STYLES, stored.colorStyle, fallback.colorStyle),
		colors: parsePalette(stored.colors) ?? fallback.colors,
		labels: Array.isArray(stored.labels)
			? normalizeLabels(stored.labels.filter((label) => typeof label === 'string'))
			: fallback.labels,
		doneOrder: oneOf(DONE_ORDERS, stored.doneOrder, fallback.doneOrder),
		groupDone: flag(stored.groupDone, fallback.groupDone),
		useTrash: flag(stored.useTrash, fallback.useTrash),
		trashDays:
			stored.trashDays === null || integerIn(stored.trashDays, 1, MAX_TRASH_DAYS)
				? stored.trashDays
				: fallback.trashDays,
		lastTrashDays: integerIn(stored.lastTrashDays, 1, MAX_TRASH_DAYS)
			? stored.lastTrashDays
			: fallback.lastTrashDays,
		onboarded: flag(stored.onboarded, fallback.onboarded),
		speechConsent: flag(stored.speechConsent, fallback.speechConsent),
		notifications: flag(stored.notifications, fallback.notifications),
		offerNotifications: flag(stored.offerNotifications, fallback.offerNotifications),
		lastBackup: typeof stored.lastBackup === 'number' ? stored.lastBackup : fallback.lastBackup,
		keyCards: parseKeyCards(stored.keyCards) ?? fallback.keyCards
	};
}

function defaults(): Settings {
	return {
		language: preferredLocale(browser ? navigator.languages : []),
		dictationLanguage: LANGUAGE_OF_APP,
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
		colors: DEFAULT_COLORS.map((color) => ({ ...color })),
		labels: [],
		doneOrder: 'original',
		groupDone: false,
		useTrash: true,
		trashDays: null,
		lastTrashDays: 30,
		onboarded: false,
		speechConsent: false,
		notifications: false,
		offerNotifications: true,
		lastBackup: null,
		keyCards: []
	};
}

/** The defaults until `loadSettings`, which runs before anything is shown. */
export const settings = $state<Settings>(defaults());

// Every text asks for the language when it is shown, so a new one is shown at once.
overwriteGetLocale(() => settings.language);

/** What belongs to this device and not into a backup. */
const DEVICE_ONLY = [
	'onboarded',
	'speechConsent',
	'notifications',
	'offerNotifications',
	'lastBackup',
	'keyCards'
];

export const backupSettings = () =>
	JSON.stringify(settings, (key, value: unknown) =>
		DEVICE_ONLY.includes(key) ? undefined : value
	);

/** The arguments of `formatDate` chosen by the user. */
export const dateStyle = () => ({
	format: settings.dateFormat,
	pattern: settings.datePattern,
	locale: formatLocale()
});

function applyAppearance() {
	const root = document.documentElement;
	root.lang = settings.language;
	root.dataset.theme = settings.theme;
	root.dataset.font = settings.font;
	root.style.setProperty('--note-font-size', `${settings.size}px`);
	const tones = accentTones(settings.accent);
	root.style.setProperty('--accent-on-light', tones.light);
	root.style.setProperty('--accent-on-dark', tones.dark);
	platform().colorSystemBars(settings.theme);
}

/**
 * Reads the settings, and from then on follows the changes made in other windows. Saving writes
 * all of the settings, so a window that missed a change would take it back.
 */
export async function loadSettings() {
	const store = platform().settings;
	const show = (stored: unknown) => {
		Object.assign(settings, parseSettings(stored ?? {}, defaults()));
		applyAppearance();
	};
	try {
		show(await store.load());
	} catch (error) {
		notices.error(m['errors.read_settings'](), error);
		show(null);
	}
	store.watch(show);
}

export function updateSettings(change: Partial<Settings>) {
	Object.assign(settings, change);
	applyAppearance();
	platform()
		.settings.save($state.snapshot(settings))
		.catch((error: unknown) => notices.error(m['errors.save_settings'](), error));
}
