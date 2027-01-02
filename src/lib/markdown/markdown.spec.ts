import { getSchema, type JSONContent } from '@tiptap/core';
import { describe, expect, it } from 'vitest';
import { emptyDraft, type Note } from '../domain/note.ts';
import { memoExtensions } from '../editor/schema.ts';
import { attachmentRefs } from './attachments.ts';
import { cardDeadline, cardPreview } from './card-cache.ts';
import { docToMarkdown, markdownToDoc } from './convert.ts';
import { toPlainLists, toTaskLists } from './lists.ts';
import { buildPreview, extractTasks, nearestDeadline } from './outline.ts';
import { remindersOf } from './reminders.ts';

const schema = getSchema(memoExtensions());

/** Goes through the real editor schema, just like saving from WYSIWYG. */
function roundTrip(markdown: string) {
	const node = schema.nodeFromJSON(markdownToDoc(markdown));
	node.check();
	return docToMarkdown(node.toJSON() as JSONContent);
}

describe('Markdown ↔ editor round-trip', () => {
	it.each([
		['headings and emphasis', '# Title\n\nText **bold** and *italic* and ~~strikethrough~~.'],
		['nested emphasis', '**bold *and italic* further**'],
		['bold code and link', '**`code`** and [**link**](https://example.com "Title")'],
		['lists', '- one\n  - two\n- three'],
		['an ordered list starting at 3', '3. three\n4. four'],
		['a TODO list with subtasks', '- [ ] Task\n  - [ ] Subtask\n- [x] Done task'],
		['a mixed list', '- [ ] task\n- plain item'],
		['an ordered task list', '1. [ ] first\n2. [x] second'],
		['a quote, code and rule', '> quote\n\n```js\nconst a = 1;\n```\n\n---\n\nend'],
		['a hard line break', 'first\\\nsecond'],
		['an attachment image', '![Photo](memo://attachments/abc-123)'],
		['a recording', 'Before **[voice.wav](memo://attachments/a)** after'],
		['a recording with formatted text', '[**my** voice](memo://attachments/a)'],
		['HTML in the content', '<script>alert(1)</script>\n\ntext <b>x</b> further'],
		['a task due date', '- [ ] Task [remind:2027-01-15 09:30]'],
		['an important task with a due date', '- [x] ★ Report [remind:2027-01-15 09:30]']
	])('preserves %s unchanged', (_name, markdown) => {
		expect(roundTrip(markdown)).toBe(markdown);
	});

	it('a link to an attachment is a recording, which a card does not repeat as text', () => {
		const markdown = 'Text\n\n[voice.wav](memo://attachments/a)';
		expect(markdownToDoc(markdown).content?.[1].content).toMatchObject([
			{ type: 'recording', attrs: { name: 'voice.wav', src: 'memo://attachments/a' } }
		]);
		expect(buildPreview({ type: 'note', body: markdown })).toMatchObject({
			lines: [{ text: 'Text' }]
		});
	});

	it('preserves a GFM table with its alignment', () => {
		const table = '| A | B |\n| :- | -: |\n| 1 | x\\|y |\n|   | 2 |';
		const once = roundTrip(table);
		expect(once).toContain('| :- | -');
		expect(once).toContain('x\\|y');
		expect(once).not.toContain('<');
		expect(roundTrip(once)).toBe(once);
	});

	it.each([
		['- [ ]'],
		['- [x]'],
		['- [ ] first\n- [ ]'],
		['- [ ]\n  - [ ] subtask'],
		['- [ ] parent\n  - [ ]']
	])('an empty task stays a checkbox: %j', (markdown) => {
		const once = roundTrip(markdown);
		expect(once).toBe(markdown);
		expect(extractTasks(once).length).toBeGreaterThan(0);
		expect(JSON.stringify(markdownToDoc(once))).not.toContain('[ ]');
	});

	it('a literal escaped “[ ]” in an item does not become a task', () => {
		expect(extractTasks('- \\[ ]')).toEqual([]);
	});

	it('ignores empty paragraphs added by the editor', () => {
		expect(
			docToMarkdown({
				type: 'doc',
				content: [
					{ type: 'paragraph', content: [{ type: 'text', text: 'a' }] },
					{ type: 'paragraph' }
				]
			})
		).toBe('a');
	});

	it('moves spaces out of bold so the Markdown stays valid', () => {
		const markdown = docToMarkdown({
			type: 'doc',
			content: [
				{
					type: 'paragraph',
					content: [
						{ type: 'text', text: 'word ', marks: [{ type: 'bold' }] },
						{ type: 'text', text: 'next' }
					]
				}
			]
		});
		expect(markdown).toBe('**word** next');
	});
});

describe('HTML safety', () => {
	it('HTML becomes text in a rawHtml node, not document elements', () => {
		const doc = markdownToDoc('<img src=x onerror=alert(1)>');
		expect(doc.content).toEqual([
			{ type: 'rawHtml', attrs: { value: '<img src=x onerror=alert(1)>' } }
		]);
	});

	it('the preview does not show HTML tags', () => {
		const preview = buildPreview({ type: 'note', body: '<table><tr><td>a</td></tr></table>' });
		expect(JSON.stringify(preview)).not.toContain('<');
	});
});

describe('Task importance', () => {
	it('reads the star as a flag and removes it from the text', () => {
		expect(extractTasks('- [ ] ★ Important')).toMatchObject([
			{ text: 'Important', important: true }
		]);
	});

	it('does not duplicate the star on repeated saves', () => {
		const once = roundTrip('- [ ] ★★ ★ Important');
		expect(once).toBe('- [ ] ★ Important');
		expect(roundTrip(once)).toBe(once);
	});

	it('does not add a second star when the user typed it manually', () => {
		const doc = markdownToDoc('- [ ] ★ x');
		const item = doc.content![0].content![0];
		item.content![0].content = [{ type: 'text', text: '★ x' }];
		expect(docToMarkdown(doc)).toBe('- [ ] ★ x');
	});

	it('applies to subtasks too', () => {
		expect(extractTasks('- [ ] a\n  - [ ] ★ b')[0].children[0].important).toBe(true);
	});
});

describe('Due dates', () => {
	it('parses a task due date and removes the marker from the text', () => {
		expect(extractTasks('- [ ] Task [remind:2027-01-15 09:30]')).toMatchObject([
			{ text: 'Task', remindAt: '2027-01-15 09:30' }
		]);
	});

	it('leaves an invalid date as plain text', () => {
		const [task] = extractTasks('- [ ] x [remind:2027-02-30 09:30]');
		expect(task.remindAt).toBeNull();
		expect(task.text).toContain('2027-02-30');
	});

	it('the nearest due date skips done tasks', () => {
		expect(
			nearestDeadline({
				remindAt: '2027-03-01 08:00',
				body: '- [x] a [remind:2027-01-01 08:00]\n- [ ] b [remind:2027-02-01 08:00]'
			})
		).toBe('2027-02-01 08:00');
	});
});

describe('Card cache', () => {
	const note: Note = {
		...emptyDraft(),
		id: 'cached',
		body: '- [ ] a [remind:2027-01-15 09:30]',
		createdAt: 1,
		updatedAt: 1,
		archived: false,
		deletedAt: null
	};

	it('reuses the result for a reloaded note and recomputes after an edit', () => {
		const preview = cardPreview(note);
		expect(cardPreview({ ...note })).toBe(preview);
		expect(cardDeadline(note)).toBe('2027-01-15 09:30');

		const edited = { ...note, body: '- [ ] b [remind:2027-02-01 10:00]' };
		expect(cardPreview(edited)).toMatchObject({ lines: [{ text: 'b' }] });
		expect(cardDeadline(edited)).toBe('2027-02-01 10:00');
	});
});

describe('Card preview', () => {
	it('for a TODO shows unfinished first-level tasks, and only counts those done', () => {
		const preview = buildPreview({
			type: 'todo',
			body: '- [x] B\n- [ ] A\n  - [ ] nested\n  - [x] nested too'
		});
		expect(preview).toEqual({
			kind: 'todo',
			open: [{ kind: 'task', text: 'A', checked: false, important: false }],
			done: 2,
			more: 1
		});
	});

	it('leaves every picture and recording to the carousel', () => {
		const media =
			'![a](memo://attachments/1)\n\n![b](memo://attachments/2)\n\n[clip.webm](memo://attachments/3)';
		expect(buildPreview({ type: 'todo', body: media })).toEqual({ kind: 'lines', lines: [] });
		expect(buildPreview({ type: 'note', body: `${media}\n\nsdsdd` })).toEqual({
			kind: 'lines',
			lines: [{ kind: 'text', text: 'sdsdd', important: false }]
		});
	});

	it('counts the unfinished tasks of a list that the card leaves out', () => {
		const list = (count: number) =>
			Array.from({ length: count }, (_, i) => `- [ ] ${i}`).join('\n');
		const more = (body: string, options = {}, type: 'todo' | 'note' = 'todo') => {
			const preview = buildPreview({ type, body }, options);
			return preview.kind === 'todo' ? preview.more : null;
		};
		expect(more(list(5))).toBeUndefined();
		expect(more(list(6))).toBe(1);
		expect(more('- [ ] a\n  - [ ] hidden')).toBe(1);
		const done = '- [x] x\n- [x] y\n- [x] z';
		expect(more(`${list(4)}\n${done}`)).toBeUndefined();
		expect(more(`${done}\n${list(17)}`)).toBe(12);
		expect(more('- [ ] ★ a\n- [ ] b', { focusImportant: true })).toBe(1);
		expect(more('- [ ] ★ a\n- [ ] b', { focusImportant: true }, 'note')).toBeUndefined();
	});

	it('shows only unfinished tasks in the important view, the starred ones first', () => {
		const body = '- [x] ★ old\n- [ ] a\n  - [ ] ★ deep';
		const texts = (important: boolean) => {
			const preview = buildPreview({ type: 'todo', body, important }, { focusImportant: true });
			return preview.kind === 'todo' && preview.open.map((line) => line.text);
		};
		expect(texts(false)).toEqual(['deep']);
		expect(texts(true)).toEqual(['deep', 'a']);
	});

	it('limits the number of items to five', () => {
		const body = Array.from({ length: 6 }, (_, i) => `- [x] d${i}\n- [ ] o${i}`).join('\n');
		const preview = buildPreview({ type: 'todo', body });
		expect(preview.kind === 'todo' && preview.open.length).toBe(5);
	});

	it('removes technical markers and shows text instead of syntax', () => {
		const preview = buildPreview({
			type: 'note',
			body: '## Plan [remind:2027-01-15 09:30]\n\n| a | b |\n| - | - |\n| 1 | 2 |'
		});
		expect(preview).toMatchObject({
			kind: 'lines',
			lines: [{ text: 'Plan' }, { text: 'a · b' }, { text: '1 · 2' }]
		});
	});
});

describe('Note ↔ TODO list conversion', () => {
	it('turns every paragraph and list item into a checkbox', () => {
		expect(toTaskLists('Intro\n\n1. a\n2. b\n   - c')).toBe(
			'- [ ] Intro\n- [ ] a\n- [ ] b\n  - [ ] c'
		);
	});

	it('turns checkboxes back into bullets, keeping the star and due date', () => {
		const plain = toPlainLists('- [ ] ★ a [remind:2027-01-15 09:30]\n- [x] b');
		expect(plain).toBe('- ★ a [remind:2027-01-15 09:30]\n- b');
		expect(toTaskLists(plain)).toBe('- [ ] ★ a [remind:2027-01-15 09:30]\n- [ ] b');
	});
});

describe('Reminders', () => {
	const note = (change: Partial<Note>): Note => ({
		...emptyDraft(),
		id: 'a',
		createdAt: 1,
		updatedAt: 1,
		archived: false,
		deletedAt: null,
		...change
	});
	const reminders = (change: Partial<Note>) =>
		remindersOf([note(change)], () => 'then').map(({ title, body }) => [title, body]);

	it('covers the note and its unfinished tasks at any depth', () => {
		expect(
			reminders({
				title: 'Plan',
				remindAt: '2027-01-15 09:30',
				body: '- [x] a [remind:2027-01-15 10:00]\n  - [ ] b [remind:2027-01-15 11:00]\n- [ ] c'
			})
		).toEqual([
			['Plan', 'then\n• c'],
			['Plan: b', 'then']
		]);
	});

	it('names an untitled note by its first line and shows what follows', () => {
		expect(reminders({ remindAt: '2027-01-15 09:30', body: 'Call Ann\n\nabout it' })).toEqual([
			['Call Ann', 'then\nabout it']
		]);
	});

	it('does not put one task of an untitled list under another', () => {
		expect(
			reminders({
				type: 'todo',
				remindAt: '2027-01-15 09:30',
				body: '- [ ] a [remind:2027-01-15 10:00]\n- [ ] b [remind:2027-01-15 11:00]'
			})
		).toEqual([
			['To-do list', 'then\n• a\n• b'],
			['a', 'then'],
			['b', 'then']
		]);
	});

	it('stars what is important', () => {
		expect(
			reminders({
				title: 'Shop',
				type: 'todo',
				important: true,
				remindAt: '2027-01-15 09:30',
				body: '- [ ] ★ milk [remind:2027-01-15 10:00]'
			})
		).toEqual([
			['★ Shop', 'then\n• ★ milk'],
			['★ Shop: milk', 'then']
		]);
	});

	it('shows only the first lines of the content, shortened', () => {
		const [[, body]] = reminders({
			title: 'Long',
			remindAt: '2027-01-15 09:30',
			body: `${'x'.repeat(200)}\n\nb\n\nc\n\nd`
		});
		expect(body.split('\n')).toEqual(['then', `${'x'.repeat(79)}…`, 'b', 'c']);
	});

	it('leaves out archived and deleted notes', () => {
		expect(reminders({ remindAt: '2027-01-15 09:30', archived: true })).toEqual([]);
		expect(reminders({ remindAt: '2027-01-15 09:30', deletedAt: 1 })).toEqual([]);
	});
});

describe('Attachments', () => {
	it('saves a memo:// address and never blob:', () => {
		const markdown = roundTrip(
			'![Photo](memo://attachments/a1) [recording](memo://attachments/a2)'
		);
		expect(markdown).toContain('memo://attachments/a1');
		expect(markdown).not.toContain('blob:');
		expect(attachmentRefs(markdown)).toEqual([
			{ id: 'a1', name: 'Photo', image: true },
			{ id: 'a2', name: 'recording', image: false }
		]);
	});
});
