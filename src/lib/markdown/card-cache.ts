/**
 * Cards are recreated on every return to the list and every sort change,
 * but Markdown only has to be parsed again after an edit.
 */
import type { Note } from '../domain/note.ts';
import { buildPreview, nearestDeadline } from './outline.ts';

function cachedByNote<T>(compute: (note: Note) => T) {
	const cache = new Map<string, { source: Note; value: T }>();
	return (note: Note): T => {
		const hit = cache.get(note.id);
		// Notes are new objects after every reload, so compare the inputs, not the references.
		if (
			hit &&
			hit.source.body === note.body &&
			hit.source.type === note.type &&
			hit.source.remindAt === note.remindAt
		) {
			return hit.value;
		}
		const value = compute(note);
		cache.set(note.id, { source: note, value });
		return value;
	};
}

export const cardPreview = cachedByNote((note) => buildPreview(note));
export const cardDeadline = cachedByNote(nearestDeadline);
