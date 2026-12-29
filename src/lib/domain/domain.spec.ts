import { describe, expect, it } from 'vitest';
import { allLabels, cardLabels, filterNotes, NO_LABEL, sortNotes } from './list.ts';
import { emptyDraft, InvalidNoteError, isBlankDraft, parseNote, type Note } from './note.ts';

const note = (id: string, fields: Partial<Note> = {}): Note => ({
	...emptyDraft(),
	id,
	createdAt: 0,
	updatedAt: 0,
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
		['color', 'pink'],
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
});

describe('Blank draft', () => {
	it.each(['', '- [ ]', '- [ ]\n- [x]\n  - [ ]', '1. [ ]', '-'])(
		'has nothing worth saving: %j',
		(body) => {
			expect(isBlankDraft({ title: ' ', body })).toBe(true);
		}
	);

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
		expect(allLabels([...notes, note('again', { labels: ['Work'] })])).toEqual(['Home', 'Work']);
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
		note('old-important', { important: true, updatedAt: 1 }),
		note('later', { remindAt: '2027-03-01 10:00', updatedAt: 2 }),
		note('sooner', { body: '- [ ] a [remind:2027-02-01 10:00]', updatedAt: 3 })
	];

	it.each([
		['updated', ['sooner', 'later', 'old-important']],
		['important', ['old-important', 'sooner', 'later']],
		['deadline', ['sooner', 'later', 'old-important']]
	] as const)('orders by %s', (mode, expected) => {
		expect(ids(sortNotes(notes, mode))).toEqual(expected);
	});
});

describe('Card labels', () => {
	it('shows up to three labels', () => {
		expect(cardLabels(['a', 'b', 'c'])).toEqual({ shown: ['a', 'b', 'c'], more: 0 });
	});

	it('shows two and a counter when there are more', () => {
		expect(cardLabels(['a', 'b', 'c', 'd'])).toEqual({ shown: ['a', 'b'], more: 2 });
	});
});
