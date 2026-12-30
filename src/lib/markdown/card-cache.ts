/**
 * Cards are recreated on every return to the list and every sort change,
 * but Markdown only has to be parsed again after an edit.
 */
import type { Note } from '../domain/note.ts';
import {
	buildPreview,
	extractTasks,
	flattenTasks,
	nearestDeadline,
	type PreviewOptions
} from './outline.ts';
import { parseTodo } from './todo.ts';

function cachedByNote<T, O = undefined>(compute: (note: Note, options: O) => T) {
	const cache = new Map<string, { source: Note; value: T }>();
	return (note: Note, options?: O): T => {
		const key = options === undefined ? note.id : `${note.id}\n${JSON.stringify(options)}`;
		const hit = cache.get(key);
		// Notes are new objects after every reload, so compare the inputs, not the references.
		if (
			hit &&
			hit.source.body === note.body &&
			hit.source.type === note.type &&
			hit.source.remindAt === note.remindAt &&
			hit.source.important === note.important
		) {
			return hit.value;
		}
		const value = compute(note, options as O);
		cache.set(key, { source: note, value });
		return value;
	};
}

export const cardPreview = cachedByNote((note, options: PreviewOptions | undefined) =>
	buildPreview(note, options)
);
export const cardDeadline = cachedByNote(nearestDeadline);
/** Pictures and recordings for the carousel of a card. */
export const cardMedia = cachedByNote(({ body }) =>
	body.includes('memo://') || body.includes('![') ? parseTodo(body).media : []
);
/** Whether an unfinished task of the note is starred. */
export const hasImportantTask = cachedByNote(
	({ body }) =>
		body.includes('★') &&
		flattenTasks(extractTasks(body)).some((task) => task.important && !task.checked)
);
/** The text of the content as a reader sees it, for searching. */
export const contentText = cachedByNote(({ body }) => {
	const { items, media } = parseTodo(body);
	return [...items.map((item) => item.text), ...media.map((item) => item.name)].join('\n');
});
