import { isColorId } from './palette.ts';

export const NOTE_TYPES = ['note', 'todo'] as const;
export type NoteType = (typeof NOTE_TYPES)[number];

/** Types that no longer exist; records using them are read as plain notes. */
const RETIRED_TYPES = ['mixed', 'photo', 'audio', 'video'];

export interface NoteDraft {
	type: NoteType;
	title: string;
	/** Markdown, the portable source of the content. */
	body: string;
	labels: string[];
	/** Id of a color in the palette of the settings. */
	color: string | null;
	important: boolean;
	/** Local due date in `YYYY-MM-DD HH:mm` format. */
	remindAt: string | null;
}

/** Where the note is kept; changing it is not an edit of the content. */
export interface NoteStatus {
	archived: boolean;
	/** When the note was moved to the trash, `null` outside of it. */
	deletedAt: number | null;
}

export interface Note extends NoteDraft, NoteStatus {
	id: string;
	createdAt: number;
	updatedAt: number;
}

export const emptyDraft = (): NoteDraft => ({
	type: 'note',
	title: '',
	body: '',
	labels: [],
	color: null,
	important: false,
	remindAt: null
});

const LEADING_STARS = /^\s*(?:★\s*)+/;

export const hasLeadingStar = (text: string) => LEADING_STARS.test(text);
export const stripLeadingStars = (text: string) => text.replace(LEADING_STARS, '');

export function normalizeLabels(labels: readonly string[]): string[] {
	return [...new Set(labels.map((label) => label.trim()).filter(Boolean))];
}

/**
 * “Title (copy)”, then “Title (copy 2)” and so on: the first one not yet `taken`. The first of
 * the `words` marks the copy; any of them is taken for the mark of an earlier one.
 */
export function copyTitle(
	title: string,
	taken: ReadonlySet<string>,
	words: readonly string[]
): string {
	const base = title.replace(new RegExp(`\\s*\\((?:${words.join('|')})(?: \\d+)?\\)$`), '');
	for (let n = 1; ; n++) {
		const mark = n === 1 ? `(${words[0]})` : `(${words[0]} ${n})`;
		const candidate = [base, mark].filter(Boolean).join(' ');
		if (!taken.has(candidate)) return candidate;
	}
}

/** A star in the title is the portable notation for importance; the app keeps only the flag. */
export function normalizeDraft(draft: NoteDraft): NoteDraft {
	const important = draft.important || hasLeadingStar(draft.title);
	return {
		...draft,
		important,
		title: stripLeadingStars(draft.title).trim(),
		labels: normalizeLabels(draft.labels)
	};
}

/** A list marker with nothing but an empty or checked box, and the time it was checked. */
const EMPTY_LIST_ITEM = /^\s*(?:[-*+]|\d+[.)])(?:\s+\[[ xX]\])?(?:\s+\[done:[\d :.-]+\])?\s*$/gm;

/** Neither a title nor any text: list markers and empty checkboxes do not count. */
export function isBlankDraft({ title, body }: Pick<NoteDraft, 'title' | 'body'>): boolean {
	return !title.trim() && !body.replace(EMPTY_LIST_ITEM, '').trim();
}

export class InvalidNoteError extends Error {
	readonly field: string;

	constructor(field: string) {
		super(`Invalid field “${field}” in a stored note`);
		this.field = field;
	}
}

const DATE_TIME = /^(\d{4})-(\d{2})-(\d{2}) (\d{2}):(\d{2})$/;

export function isValidDateTime(value: string): boolean {
	const match = DATE_TIME.exec(value);
	if (!match) return false;
	const [, y, m, d, h, min] = match.map(Number);
	const date = new Date(y, m - 1, d);
	return (
		date.getFullYear() === y &&
		date.getMonth() === m - 1 &&
		date.getDate() === d &&
		h < 24 &&
		min < 60
	);
}

function isRecord(value: unknown): value is Record<string, unknown> {
	return typeof value === 'object' && value !== null && !Array.isArray(value);
}

const isOneOf = <T extends string>(options: readonly T[], value: unknown): value is T =>
	typeof value === 'string' && (options as readonly string[]).includes(value);

/** Validates a record read from storage. Throws `InvalidNoteError` describing the problem. */
export function parseNote(value: unknown): Note {
	const fail = (field: string): never => {
		throw new InvalidNoteError(field);
	};
	if (!isRecord(value)) return fail('record');
	const { id, title, body, labels, color, important, remindAt, createdAt, updatedAt } = value;
	const type = RETIRED_TYPES.includes(value.type as string) ? 'note' : value.type;
	// Records written before archiving and the trash existed have neither field.
	const { archived = false, deletedAt = null } = value;

	if (typeof id !== 'string' || !id) return fail('id');
	if (!isOneOf(NOTE_TYPES, type)) return fail('type');
	if (typeof title !== 'string') return fail('title');
	if (typeof body !== 'string') return fail('body');
	if (!Array.isArray(labels) || !labels.every((l): l is string => typeof l === 'string'))
		return fail('labels');
	if (color !== null && !isColorId(color)) return fail('color');
	if (typeof important !== 'boolean') return fail('important');
	if (remindAt !== null && !(typeof remindAt === 'string' && isValidDateTime(remindAt)))
		return fail('remindAt');
	if (typeof createdAt !== 'number' || !Number.isFinite(createdAt)) return fail('createdAt');
	if (typeof updatedAt !== 'number' || !Number.isFinite(updatedAt)) return fail('updatedAt');
	if (typeof archived !== 'boolean') return fail('archived');
	if (deletedAt !== null && !(typeof deletedAt === 'number' && Number.isFinite(deletedAt)))
		return fail('deletedAt');

	return {
		id,
		type,
		title,
		body,
		labels: [...labels],
		color,
		important,
		remindAt,
		createdAt,
		updatedAt,
		archived,
		deletedAt
	};
}
