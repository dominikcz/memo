import { describe, expect, it } from 'vitest';
import { ACCENTS, accentTones, contrast } from './color.ts';
import { mergePalettes } from './palette.ts';
import { formatDate, type DateFormat } from './date-format.ts';
import {
	allLabels,
	cardLabels,
	filterNotes,
	NO_LABEL,
	notesInView,
	searchNotes,
	sortNotes
} from './list.ts';
import {
	copyTitle,
	emptyDraft,
	InvalidNoteError,
	isBlankDraft,
	parseNote,
	type Note
} from './note.ts';

const note = (id: string, fields: Partial<Note> = {}): Note => ({
	...emptyDraft(),
	id,
	createdAt: 0,
	updatedAt: 0,
	archived: false,
	deletedAt: null,
	...fields
});

const ids = (notes: Note[]) => notes.map((n) => n.id);

describe('Stored record validation', () => {
	const valid = note('a', { labels: ['x'], color: 'red', remindAt: '2027-01-15 09:30' });

	it('returns a valid note without unknown fields', () => {
		expect(parseNote({ ...valid, extra: true })).toStrictEqual(valid);
	});

	it.each([
		['id', ''],
		['type', 'unknown'],
		['title', 1],
		['body', null],
		['labels', ['x', 2]],
		['color', 'not an id'],
		['important', 'yes'],
		['remindAt', '2027-02-30 09:30'],
		['createdAt', Number.NaN],
		['updatedAt', '1']
	])('names the invalid field %s', (field, value) => {
		const read = () => parseNote({ ...valid, [field]: value });
		expect(read).toThrow(InvalidNoteError);
		expect(read).toThrow(`“${field}”`);
	});

	it('rejects a value that is not an object', () => {
		expect(() => parseNote([])).toThrow(InvalidNoteError);
	});

	it.each(['mixed', 'photo', 'audio', 'video'])('reads a retired %s note as a note', (type) => {
		expect(parseNote({ ...valid, type }).type).toBe('note');
	});

	it('reads a record from before archiving and the trash as an active note', () => {
		const old: Partial<Note> = { ...valid };
		delete old.archived;
		delete old.deletedAt;
		expect(parseNote(old)).toMatchObject({ archived: false, deletedAt: null });
	});
});

describe('Merged palettes', () => {
	it('takes the restored colors, keeping what notes here point at', () => {
		const current = [
			{ id: 'mine', value: '#AA0000' },
			{ id: 'used', value: '#00bb00' },
			{ id: 'spare', value: '#0000cc' }
		];
		const restored = [
			{ id: 'theirs', value: '#aa0000' },
			{ id: 'new', value: '#123456' }
		];

		expect(mergePalettes(current, restored, new Set(['used']))).toEqual([
			{ id: 'mine', value: '#aa0000' },
			{ id: 'new', value: '#123456' },
			{ id: 'used', value: '#00bb00' }
		]);
	});
});

describe('Accent color', () => {
	it.each([...Object.keys(ACCENTS), '#ffff00', '#000000', '#ffffff', '#1d1d21'])(
		'stays readable on both themes: %s',
		(color) => {
			const tones = accentTones(color);
			expect(contrast(tones.light, '#f5f5f2')).toBeGreaterThanOrEqual(4.5);
			expect(contrast(tones.dark, '#1d1d21')).toBeGreaterThanOrEqual(4.5);
		}
	);
});

describe('Blank draft', () => {
	it.each([
		'',
		'- [ ]',
		'- [ ]\n- [x]\n  - [ ]',
		'1. [ ]',
		'-',
		'- [x] [done:2027-01-10 18:05:12.000]'
	])('has nothing worth saving: %j', (body) => {
		expect(isBlankDraft({ title: ' ', body })).toBe(true);
	});

	it.each([
		['Title', ''],
		['', '- [ ] a'],
		['', '![photo](memo://attachments/1)']
	])('keeps title %j with body %j', (title, body) => {
		expect(isBlankDraft({ title, body })).toBe(false);
	});
});

describe('Label filter', () => {
	const notes = [
		note('work', { labels: ['Work'] }),
		note('home', { labels: ['Home'] }),
		note('no')
	];

	it('lists every label once, alphabetically', () => {
		const labels = [...notes, note('again', { labels: ['Work'] })];
		expect(allLabels(labels, 'en')).toEqual(['Home', 'Work']);
	});

	it('shows everything when nothing is selected', () => {
		expect(ids(filterNotes(notes, new Set()))).toEqual(['work', 'home', 'no']);
	});

	it('adds up the selected options, including “No label”', () => {
		expect(ids(filterNotes(notes, new Set(['Work', NO_LABEL])))).toEqual(['work', 'no']);
	});
});

describe('Sorting', () => {
	const notes = [
		note('old-important', { important: true, createdAt: 4, updatedAt: 1 }),
		note('later', { remindAt: '2027-03-01 10:00', createdAt: 3, updatedAt: 2 }),
		note('sooner', { body: '- [ ] a [remind:2027-02-01 10:00]', createdAt: 2, updatedAt: 3 }),
		note('just-edited', { createdAt: 1, updatedAt: 4 })
	];

	// Editing moves a note only in the order of changes.
	it.each([
		['created', ['old-important', 'later', 'sooner', 'just-edited']],
		['updated', ['just-edited', 'sooner', 'later', 'old-important']],
		['important', ['old-important', 'later', 'sooner', 'just-edited']],
		['deadline', ['sooner', 'later', 'old-important', 'just-edited']]
	] as const)('orders by %s', (mode, expected) => {
		expect(ids(sortNotes(notes, mode))).toEqual(expected);
	});
});

describe('Card labels', () => {
	it('shows as many labels as allowed and counts the rest', () => {
		expect(cardLabels(['a', 'b'], 2)).toEqual({ shown: ['a', 'b'], more: 0 });
		expect(cardLabels(['a', 'b', 'c', 'd'], 2)).toEqual({ shown: ['a', 'b'], more: 2 });
		expect(cardLabels(['a', 'b'], 0)).toEqual({ shown: [], more: 0 });
	});
});

describe('Views', () => {
	const notes = [
		note('plain'),
		note('starred', { important: true }),
		note('task', { type: 'todo', body: '- [ ] a\n  - [ ] ★ b' }),
		note('done-task', { type: 'todo', body: '- [x] ★ a [remind:2027-01-01 10:00]' }),
		note('due', { remindAt: '2027-01-01 10:00' }),
		note('archived', { archived: true, important: true }),
		note('deleted', { deletedAt: 1, archived: true, important: true })
	];

	it.each([
		['notes', ['plain', 'starred', 'task', 'done-task', 'due']],
		['important', ['starred', 'task']],
		['reminders', ['due']],
		['archived', ['archived']],
		['deleted', ['deleted']]
	] as const)('shows the right notes in “%s”', (view, expected) => {
		expect(ids(notesInView(notes, view))).toEqual(expected);
	});
});

describe('Search', () => {
	const notes = [
		note('turtle', { title: 'Żółw', labels: ['Pets'] }),
		note('list', { type: 'todo', body: '- [ ] Buy **lettuce** [remind:2027-01-15 09:30]' })
	];

	it.each([
		['zolw', ['turtle']],
		['pets', ['turtle']],
		['lettuce buy', ['list']],
		['remind', []],
		['  ', ['turtle', 'list']]
	])('finds %j', (query, expected) => {
		expect(ids(searchNotes(notes, query))).toEqual(expected);
	});
});

describe('Copy title', () => {
	it('numbers further copies and reuses the base of a copy', () => {
		const copy = (title: string, taken: string) => copyTitle(title, new Set([taken]), ['copy']);
		expect(copy('Trip', 'Trip')).toBe('Trip (copy)');
		expect(copy('Trip (copy)', 'Trip (copy)')).toBe('Trip (copy 2)');
		expect(copy('', '(copy)')).toBe('(copy 2)');
	});

	it('recognizes a copy made in another language', () => {
		const words = ['kopia', 'copy', 'копія'];
		expect(copyTitle('Trip (copy 2)', new Set(['Trip (copy 2)']), words)).toBe('Trip (kopia)');
		expect(copyTitle('Trip (копія)', new Set(['Trip (kopia)']), words)).toBe('Trip (kopia 2)');
	});
});

describe('Date format', () => {
	const now = new Date(2026, 11, 29, 12, 0);
	const date = (days: number) => new Date(2026, 11, 29 + days, 9, 5);
	const format = (days: number, style: DateFormat, pattern = '', locale = 'en-US') =>
		formatDate(date(days), { format: style, pattern, locale }, { now });

	it.each([
		[0, 'today'],
		[-3, '3 days ago'],
		[1, 'tomorrow'],
		[-8, 'last week'],
		[-40, 'last month'],
		[-400, 'last year']
	])('writes %d days from now as “%s”', (days, expected) => {
		expect(format(days, 'relative')).toBe(expected);
	});

	it('writes ISO, long and custom dates', () => {
		expect(format(0, 'iso')).toBe('2026-12-29');
		expect(format(0, 'long')).toContain('Tuesday');
		expect(format(0, 'custom', "d/M/yy 'at' H:mm")).toBe('29/12/26 at 9:05');
		expect(
			formatDate(
				date(0),
				{ format: 'custom', pattern: 'dd MMM', locale: 'en-US' },
				{ now, withTime: true }
			)
		).toBe('29 Dec 09:05');
	});

	it.each([
		['en-US', 'Tuesday, December 29, 2026', '29 December', 'December 2026'],
		['pl', 'wtorek, 29 grudnia 2026', '29 grudnia', 'grudzień 2026'],
		['cs', 'úterý 29. prosince 2026', '29 prosince', 'prosinec 2026']
	])('follows the language %s', (locale, long, day, month) => {
		expect(format(0, 'long', '', locale)).toBe(long);
		expect(format(0, 'custom', 'd MMMM', locale)).toBe(day);
		expect(format(0, 'custom', 'MMMM yyyy', locale)).toBe(month);
	});
});
