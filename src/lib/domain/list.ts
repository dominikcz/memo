import { cardDeadline, contentText, hasImportantTask } from '../markdown/card-cache.ts';
import type { Note } from './note.ts';

/** Value of the “No label” filter; the control character rules out a clash with a label name. */
export const NO_LABEL = '\u0000none';

export const NOTE_VIEWS = {
	notes: 'Notes',
	important: 'Important',
	reminders: 'Reminders',
	archived: 'Archived',
	deleted: 'Deleted'
} as const;

export type NoteView = keyof typeof NOTE_VIEWS;

/** Archived and deleted notes show up in their own views only. */
export function notesInView(notes: readonly Note[], view: NoteView): Note[] {
	if (view === 'deleted') return notes.filter((note) => note.deletedAt !== null);
	const kept = notes.filter((note) => note.deletedAt === null);
	if (view === 'archived') return kept.filter((note) => note.archived);
	const active = kept.filter((note) => !note.archived);
	if (view === 'important') {
		return active.filter((note) => note.important || hasImportantTask(note));
	}
	if (view === 'reminders') return active.filter((note) => cardDeadline(note) !== null);
	return active;
}

/** The start of a sentence about what was done to notes: “2 notes have been …”. */
export const notesHaveBeen = (count: number) =>
	count === 1 ? '1 note has been' : `${count} notes have been`;

/** Ignores case and accents, so that “zolw” finds “Żółw”. */
export const fold = (text: string) =>
	text.normalize('NFD').replace(/\p{M}/gu, '').toLocaleLowerCase('en').replaceAll('ł', 'l');

/** The words to look for, folded. */
export const searchWords = (query: string) => fold(query).split(/\s+/).filter(Boolean);

/** Notes containing every word of the query in the title, the content or a label. */
export function searchNotes(notes: readonly Note[], query: string): Note[] {
	const words = searchWords(query);
	if (!words.length) return [...notes];
	return notes.filter((note) => {
		const text = fold([note.title, contentText(note), ...note.labels].join('\n'));
		return words.every((word) => text.includes(word));
	});
}

export const SORT_MODES = ['created', 'updated', 'important', 'deadline'] as const;
export type SortMode = (typeof SORT_MODES)[number];

export const SORT_LABELS: Record<SortMode, string> = {
	created: 'Recently created',
	updated: 'Recently updated',
	important: 'Important first',
	deadline: 'Nearest due date'
};

/** The labels of the notes and any `others`, each once. */
export function allLabels(notes: readonly Note[], others: readonly string[] = []): string[] {
	return [...new Set([...others, ...notes.flatMap((note) => note.labels)])].sort((a, b) =>
		a.localeCompare(b, 'en')
	);
}

/** Set union; an empty selection means “All”. */
export function filterNotes(notes: readonly Note[], selected: ReadonlySet<string>): Note[] {
	if (selected.size === 0) return [...notes];
	return notes.filter((note) =>
		note.labels.length === 0
			? selected.has(NO_LABEL)
			: note.labels.some((label) => selected.has(label))
	);
}

export function sortNotes(notes: readonly Note[], mode: SortMode): Note[] {
	const byUpdated = (a: Note, b: Note) => b.updatedAt - a.updatedAt;
	if (mode === 'created') return [...notes].sort((a, b) => b.createdAt - a.createdAt);
	if (mode === 'updated') return [...notes].sort(byUpdated);
	if (mode === 'important') {
		return [...notes].sort((a, b) => Number(b.important) - Number(a.important) || byUpdated(a, b));
	}
	const deadlines = new Map(notes.map((note) => [note.id, cardDeadline(note)]));
	return [...notes].sort((a, b) => {
		const x = deadlines.get(a.id) ?? null;
		const y = deadlines.get(b.id) ?? null;
		if (x === y) return byUpdated(a, b);
		if (x === null) return 1;
		if (y === null) return -1;
		return x.localeCompare(y);
	});
}

/** At most `max` labels on a card, followed by `+X` for the rest; 0 hides them. */
export function cardLabels(
	labels: readonly string[],
	max: number
): { shown: string[]; more: number } {
	if (max === 0) return { shown: [], more: 0 };
	return { shown: labels.slice(0, max), more: Math.max(0, labels.length - max) };
}
