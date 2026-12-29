import { cardDeadline } from '../markdown/card-cache.ts';
import type { Note } from './note.ts';

/** Value of the “No label” filter; the control character rules out a clash with a label name. */
export const NO_LABEL = '\u0000none';

export const SORT_MODES = ['updated', 'important', 'deadline'] as const;
export type SortMode = (typeof SORT_MODES)[number];

export const SORT_LABELS: Record<SortMode, string> = {
	updated: 'Recently updated',
	important: 'Important first',
	deadline: 'Nearest due date'
};

export function allLabels(notes: readonly Note[]): string[] {
	return [...new Set(notes.flatMap((note) => note.labels))].sort((a, b) =>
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

/** At most three labels; with more, two plus `+X`. */
export function cardLabels(labels: readonly string[]): { shown: string[]; more: number } {
	return labels.length > 3
		? { shown: labels.slice(0, 2), more: labels.length - 2 }
		: { shown: [...labels], more: 0 };
}
