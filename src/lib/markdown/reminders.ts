/** What the notes are to remind of. */
import { notesInView } from '../domain/list.ts';
import type { Note } from '../domain/note.ts';
import { parseDateTime, REMINDER_PREFIX } from '../domain/reminder.ts';
import type { Reminder } from '../platform/types.ts';
import { buildPreview, extractTasks, flattenTasks } from './outline.ts';

/** An untitled note goes by its first line. */
function noteName(note: Note) {
	if (note.title) return note.title;
	const preview = buildPreview(note, { limit: 1 });
	const [line] = preview.kind === 'todo' ? preview.open : preview.lines;
	return line?.text || 'Untitled note';
}

/**
 * The due dates of the notes and of their unfinished tasks; archived and deleted notes remind of
 * nothing.
 */
export function remindersOf(notes: readonly Note[], formatTime: (due: Date) => string): Reminder[] {
	return notesInView(notes, 'notes').flatMap((note) => {
		const reminder = (due: string, task: string | null): Reminder => {
			const at = parseDateTime(due);
			const name = noteName(note);
			return {
				key: `${note.id}|${due}|${task ?? ''}`,
				noteId: note.id,
				at: at.getTime(),
				title: task ?? name,
				body: task === null ? formatTime(at) : `${formatTime(at)} · ${name}`
			};
		};
		const tasks = note.body.includes(REMINDER_PREFIX) ? flattenTasks(extractTasks(note.body)) : [];
		return [
			...(note.remindAt ? [reminder(note.remindAt, null)] : []),
			...tasks
				.filter((task) => !task.checked && task.remindAt)
				.map((task) => reminder(task.remindAt!, task.text || 'Untitled task'))
		];
	});
}
