/** Made-up notes that show the effect of the settings. */
import { emptyDraft, type Note } from '../../domain/note.ts';
import { formatDoneAt } from '../../domain/reminder.ts';
import { emptyItem, type TodoItem } from '../../domain/todo.ts';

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

export const labelledNote = sample('labels', {
	title: 'Weekend plans',
	body: 'Call the family and book a table.',
	labels: ['Family', 'Home', 'Ideas', 'Travel', 'Work']
});

export const pictureNote = sample('picture', {
	title: 'Holiday',
	body: `![Mountains](${PICTURE})\n\nThe view from the cabin.`
});

export const pictureTodo = sample('todo-picture', {
	type: 'todo',
	title: 'Packing',
	body: `![Mountains](${PICTURE})\n\n- [ ] Boots\n- [ ] Map`
});

export const coloredNote = sample('color', {
	title: 'Paint the fence',
	body: 'Two coats, **green**.',
	color: 'yellow',
	labels: ['Home'],
	remindAt: dueIn(2)
});

/** For the sort order: the titles tell which note has what. */
export const sortedNotes = [
	sample('sort-new', { title: 'Created today', createdAt: ago(0), updatedAt: ago(2) }),
	sample('sort-edited', { title: 'Edited today', createdAt: ago(5), updatedAt: ago(0) }),
	sample('sort-important', { title: 'Important', important: true, createdAt: ago(9) }),
	sample('sort-due', { title: 'Due tomorrow', remindAt: dueIn(1), createdAt: ago(7) })
];

const item = (text: string, fields: Partial<TodoItem> = {}): TodoItem => ({
	...emptyItem(),
	text,
	...fields
});

/** “Bread” was done after “Milk”, so the two completion orders differ. */
export const sampleTasks: TodoItem[] = [
	item('Bread', { checked: true, doneAt: '2027-01-02 10:00:00.000' }),
	item('Eggs'),
	item('Milk', { checked: true, doneAt: '2027-01-01 10:00:00.000' }),
	item('Party'),
	item('Balloons', { depth: 1, checked: true, doneAt: '2027-01-03 10:00:00.000' }),
	item('Cake', { depth: 1 })
];
