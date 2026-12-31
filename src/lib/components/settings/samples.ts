/** Made-up notes that show the effect of the settings, in the language of the app. */
import { emptyDraft, type Note } from '../../domain/note.ts';
import { formatDoneAt } from '../../domain/reminder.ts';
import { emptyItem, type TodoItem } from '../../domain/todo.ts';
import { m } from '../../paraglide/messages.js';

const DAY = 24 * 60 * 60 * 1000;
const ago = (days: number) => Date.now() - days * DAY;

/** A due date some days ahead, in the stored format. */
const dueIn = (days: number) =>
	`${formatDoneAt(new Date(Date.now() + days * DAY)).slice(0, 10)} 09:30`;

// No parentheses: the address goes into Markdown.
const PICTURE = `data:image/svg+xml,${encodeURIComponent(
	'<svg xmlns="http://www.w3.org/2000/svg" width="320" height="144"><rect width="320" height="144" fill="#9ec5fe"/><circle cx="250" cy="40" r="22" fill="#ffd43b"/><path d="M0 144 90 60l60 50 50-36 120 70z" fill="#2f9e44"/></svg>'
)}`;

const sample = (id: string, fields: Partial<Note>): Note => ({
	...emptyDraft(),
	id: `sample-${id}`,
	createdAt: ago(3),
	updatedAt: ago(3),
	archived: false,
	deletedAt: null,
	...fields
});

export const labeledNote = () =>
	sample('labels', {
		title: m['samples.weekend'](),
		body: m['samples.weekend_text'](),
		labels: [
			m['samples.family'](),
			m['samples.home'](),
			m['samples.ideas'](),
			m['samples.travel'](),
			m['samples.work']()
		]
	});

const picture = () => `![${m['samples.mountains']()}](${PICTURE})`;

export const pictureNote = () =>
	sample('picture', {
		title: m['samples.holiday'](),
		body: `${picture()}\n\n${m['samples.holiday_text']()}`
	});

export const pictureTodo = () =>
	sample('todo-picture', {
		type: 'todo',
		title: m['samples.packing'](),
		body: `${picture()}\n\n- [ ] ${m['samples.boots']()}\n- [ ] ${m['samples.map']()}`
	});

export const coloredNote = () =>
	sample('color', {
		title: m['samples.fence'](),
		body: m['samples.fence_text'](),
		color: 'yellow',
		labels: [m['samples.home']()],
		remindAt: dueIn(2)
	});

/** For the sort order: the titles tell which note has what. */
export const sortedNotes = () => [
	sample('sort-new', {
		title: m['samples.created_today'](),
		createdAt: ago(0),
		updatedAt: ago(2)
	}),
	sample('sort-edited', {
		title: m['samples.edited_today'](),
		createdAt: ago(5),
		updatedAt: ago(0)
	}),
	sample('sort-important', {
		title: m['samples.important'](),
		important: true,
		createdAt: ago(9)
	}),
	sample('sort-due', {
		title: m['samples.due_tomorrow'](),
		remindAt: dueIn(1),
		createdAt: ago(7)
	})
];

const item = (text: string, fields: Partial<TodoItem> = {}): TodoItem => ({
	...emptyItem(),
	text,
	...fields
});

/** “Bread” was done after “Milk”, so the two completion orders differ. */
export const sampleTasks = (): TodoItem[] => [
	item(m['samples.bread'](), { checked: true, doneAt: '2027-01-02 10:00:00.000' }),
	item(m['samples.eggs']()),
	item(m['samples.milk'](), { checked: true, doneAt: '2027-01-01 10:00:00.000' }),
	item(m['samples.party']()),
	item(m['samples.balloons'](), { depth: 1, checked: true, doneAt: '2027-01-03 10:00:00.000' }),
	item(m['samples.cake'](), { depth: 1 })
];
