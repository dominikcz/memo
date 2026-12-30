import { describe, expect, it } from 'vitest';
import {
	arrangeItems,
	depthRange,
	displayOrder,
	emptyItem,
	indentItem,
	itemBelow,
	moveAmongSiblings,
	moveItem,
	removeItem,
	type TodoItem
} from '../domain/todo.ts';
import { toTaskLists } from './lists.ts';
import { parseTodo, serializeTodo } from './todo.ts';

/** `A` is an item, `.A` a subtask, `A!` a done one. */
const list = (...names: string[]): TodoItem[] =>
	names.map((name) => ({
		...emptyItem(name.lastIndexOf('.') + 1),
		text: name.replace(/[.!]/g, ''),
		checked: name.endsWith('!')
	}));

const names = (items: TodoItem[] | null) =>
	items?.map((item) => '.'.repeat(item.depth) + item.text + (item.checked ? '!' : ''));

describe('TODO Markdown', () => {
	it.each([
		'- [ ] a\n  - [ ] b\n    - [x] c\n- [ ] ★ d [remind:2027-01-15 09:30]',
		'- [ ]\n- [x]',
		'![photo](memo://attachments/1)\n\n[voice.wav](memo://attachments/2)\n\n- [ ] a',
		'- [ ] 2\\*3 is \\<b> \\[x]',
		'- [x] ★ a [remind:2027-01-15 09:30] [done:2027-01-02 10:00:00.000]\n- [x] [done:2027-01-03 10:00:00.000]'
	])('survives a round trip: %j', (markdown) => {
		expect(serializeTodo(parseTodo(markdown))).toBe(markdown);
	});

	it('turns every paragraph, heading, row and code line into a plain item', () => {
		const { items } = parseTodo(
			'## **Trip**\n\nBuy [tickets](https://example.com)\nsoon\n\n> quote\n\n| a | b |\n| - | - |\n| 1 | 2 |\n\n```\nnpm i\n```\n\n---'
		);
		expect(items.map((item) => item.text)).toEqual([
			'Trip',
			'Buy tickets (https://example.com) soon',
			'quote',
			'a · b',
			'1 · 2',
			'npm i'
		]);
	});

	it('keeps nesting, done state and extra paragraphs of list items', () => {
		const { items } = parseTodo('1. one\n\n   more\n\n   - two\n2. [x] three');
		expect(names(items)).toEqual(['one', 'more', '.two', 'three!']);
	});

	it('moves pictures and attachments out of the text', () => {
		const todo = parseTodo(
			'see ![cat](memo://attachments/1)\n\n- [ ] ![dog](https://x.test/d.png)'
		);
		expect(todo.items.map((item) => item.text)).toEqual(['see']);
		expect(todo.media.map((m) => m.name)).toEqual(['cat', 'dog']);
	});

	it('lists a repeated picture once', () => {
		const picture = '![cat](memo://attachments/1)';
		expect(parseTodo(`${picture}\n\n${picture}`).media).toHaveLength(1);
	});

	it('keeps the formatting and links of items whose text did not change', () => {
		const markdown =
			'- [ ] **Ticket** [map](https://example.org/route "Route") https://example.org/a_b\n  - [ ] *key* [remind:2027-01-15 09:30]\n- [ ] Hotel';
		const todo = parseTodo(markdown);
		todo.items[2].important = true;
		todo.items[1].checked = true;

		expect(serializeTodo(todo)).toBe(
			markdown.replace('  - [ ]', '  - [x]').replace('- [ ] Hotel', '- [ ] ★ Hotel')
		);
	});

	it.each([
		'[map](https://example.org/map)',
		'[map](https://example.org/route)',
		'**[map](https://example.org/map)**',
		'[org](mailto:me@example.org)',
		'https://example.org/map',
		'www.example.org',
		'me@example.org'
	])('keeps the address of %j through two round trips', (link) => {
		const markdown = `- [ ] ${link}\n- [ ] Hotel`;
		expect(serializeTodo(parseTodo(serializeTodo(parseTodo(markdown))))).toBe(markdown);
	});

	it('writes an edited item as plain text, and leaves addresses usable', () => {
		const todo = parseTodo('- [ ] ★ **Ticket** see https://example.org/a_b?x=1');
		todo.items[0].text = 'New ticket, www.example.org or me@example.org';

		expect(serializeTodo(todo)).toBe('- [ ] ★ New ticket, www.example.org or me@example.org');
	});

	it('drops the formatting when a note is turned into a list', () => {
		expect(toTaskLists('**Buy** [tickets](https://example.com) soon')).toBe(
			'- [ ] Buy tickets (https://example.com) soon'
		);
	});

	it('serializes nothing for an empty list', () => {
		expect(serializeTodo({ items: [], media: [] })).toBe('');
	});
});

describe('TODO operations', () => {
	const items = list('a', '.a1', 'b', 'c');

	it('adds the next item directly below', () => {
		expect(itemBelow(items, 0).depth).toBe(1);
		expect(itemBelow(items, 2).depth).toBe(0);
	});

	it('removes an item with its subtasks', () => {
		expect(names(removeItem(items, 0))).toEqual(['b', 'c']);
	});

	it('indents and outdents whole subtrees', () => {
		expect(names(indentItem(list('a', 'b', '.b1'), 1, 1))).toEqual(['a', '.b', '..b1']);
		expect(names(indentItem(items, 1, -1))).toEqual(['a', 'a1', 'b', 'c']);
		expect(indentItem(items, 0, 1)).toBeNull();
		expect(indentItem(items, 1, 1)).toBeNull();
	});

	it('moves a subtree and keeps the depth valid', () => {
		expect(names(moveItem(items, 0, 4, 0))).toEqual(['b', 'c', 'a', '.a1']);
		expect(names(moveItem(items, 3, 1, 0))).toEqual(['a', '.c', '.a1', 'b']);
		expect(names(moveItem(items, 3, 3, 9))).toEqual(['a', '.a1', 'b', '.c']);
		expect(moveItem(items, 0, 1, 0)).toBeNull();
		expect(depthRange(items, 1)).toEqual([1, 1]);
	});

	it('swaps siblings in the same done state', () => {
		expect(names(moveAmongSiblings(items, 2, -1))).toEqual(['b', 'a', '.a1', 'c']);
		expect(names(moveAmongSiblings(list('a', 'x!', 'b'), 2, -1))).toEqual(['b', 'a', 'x!']);
		expect(moveAmongSiblings(items, 0, -1)).toBeNull();
	});

	it('shows done items at the bottom of their group only', () => {
		const order = displayOrder(list('a!', '.a1!', '.a2', 'b'));
		expect(order).toEqual([3, 0, 2, 1]);
	});

	const done = list('a!', 'b', '.b1!', 'c!', '.c1');
	done[0].doneAt = '2';
	done[3].doneAt = '1';
	const shown = (part: { index: number; context: boolean }[]) =>
		part.map(({ index, context }) => (context ? `(${done[index].text})` : done[index].text));

	it.each([
		['inline', ['a', 'b', 'b1', 'c', 'c1']],
		['original', ['b', 'b1', 'a', 'c', 'c1']],
		['completion', ['b', 'b1', 'c', 'c1', 'a']]
	] as const)('arranges done items in the “%s” order', (order, expected) => {
		expect(shown(arrangeItems(done, { order, group: false }).open)).toEqual(expected);
	});

	it('groups done items apart and repeats parents for their subtasks', () => {
		const arranged = arrangeItems(done, { order: 'completion', group: true });
		expect(shown(arranged.open)).toEqual(['b', '(c)', 'c1']);
		expect(shown(arranged.done)).toEqual(['(b)', 'b1', 'c', 'a']);
	});
});
