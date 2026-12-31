/** What the notes are to remind of. */
import { notesInView } from '../domain/list.ts';
import type { Note } from '../domain/note.ts';
import { parseDateTime, REMINDER_PREFIX } from '../domain/reminder.ts';
import { m } from '../paraglide/messages.js';
import type { Reminder } from '../platform/types.ts';
import { buildPreview, extractTasks, flattenTasks, type PreviewLine } from './outline.ts';

// Systems cut a notification off after a few lines.
const CONTENT_LINES = 3;
const LINE_LENGTH = 80;

const shorten = (text: string) =>
	text.length > LINE_LENGTH ? `${text.slice(0, LINE_LENGTH - 1)}…` : text;

const star = (important: boolean) => (important ? '★ ' : '');

function format({ kind, text, number, important }: PreviewLine) {
	const mark = kind === 'task' || kind === 'bullet' ? '• ' : '';
	return `${kind === 'number' ? `${number}. ` : mark}${star(!!important)}${text}`;
}

/** The title of a reminder of a whole note, and what of its content goes below. */
function describe(note: Note): [string, PreviewLine[]] {
	const preview = buildPreview(note, { limit: CONTENT_LINES + 1, groupDone: true });
	const lines = (preview.kind === 'todo' ? preview.open : preview.lines).filter(
		(line) => !line.checked
	);
	if (note.title) return [note.title, lines];
	// The first line of a list is one task of many, so it would pass for the one that is due.
	if (note.type === 'todo') return [m['notes.type.todo'](), lines];
	const [first, ...rest] = lines;
	return [first?.text ?? m['notes.untitled'](), rest];
}

/**
 * The due dates of the notes and of their unfinished tasks; archived and deleted notes remind of
 * nothing.
 */
export function remindersOf(notes: readonly Note[], formatTime: (due: Date) => string): Reminder[] {
	return notesInView(notes, 'notes').flatMap((note) => {
		const reminder = (due: string, task: string, title: string, lines: string[]): Reminder => {
			const at = parseDateTime(due);
			return {
				key: `${note.id}|${due}|${task}`,
				noteId: note.id,
				at: at.getTime(),
				title: shorten(title),
				body: [formatTime(at), ...lines].join('\n')
			};
		};
		const ofNote = (due: string) => {
			const [name, lines] = describe(note);
			return reminder(
				due,
				'',
				star(note.important) + name,
				lines.slice(0, CONTENT_LINES).map((line) => shorten(format(line)))
			);
		};
		const tasks = note.body.includes(REMINDER_PREFIX) ? flattenTasks(extractTasks(note.body)) : [];
		return [
			...(note.remindAt ? [ofNote(note.remindAt)] : []),
			...tasks
				.filter((task) => !task.checked && task.remindAt)
				.map((task) => {
					const text = task.text || m['notes.untitled_task']();
					const title = note.title ? `${note.title}: ${text}` : text;
					return reminder(task.remindAt!, text, star(task.important) + title, []);
				})
		];
	});
}
