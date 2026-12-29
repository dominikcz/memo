import { getSchema, type JSONContent } from '@tiptap/core';
import { describe, expect, it } from 'vitest';
import { emptyDraft, type Note } from '../domain/note.ts';
import { memoExtensions } from '../editor/schema.ts';
import { attachmentRefs } from './attachments.ts';
import { cardDeadline, cardPreview } from './card-cache.ts';
import { docToMarkdown, markdownToDoc } from './convert.ts';
import { toPlainLists, toTaskLists } from './lists.ts';
import { buildPreview, extractTasks, nearestDeadline } from './outline.ts';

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
		['HTML in the content', '<script>alert(1)</script>\n\ntext <b>x</b> further'],
		['a task due date', '- [ ] Task [remind:2027-01-15 09:30]'],
		['an important task with a due date', '- [x] ★ Report [remind:2027-01-15 09:30]']
	])('preserves %s unchanged', (_name, markdown) => {
		expect(roundTrip(markdown)).toBe(markdown);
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
		updatedAt: 1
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
	it('for a TODO shows only first-level tasks and the done section', () => {
		const preview = buildPreview({
			type: 'todo',
			body: '- [ ] A\n  - [ ] hidden\n- [x] B'
		});
		expect(preview).toMatchObject({ kind: 'todo', open: [{ text: 'A' }], done: [{ text: 'B' }] });
		expect(JSON.stringify(preview)).not.toContain('hidden');
	});

	it('limits the number of items to five', () => {
		const body = Array.from({ length: 4 }, (_, i) => `- [ ] o${i}\n- [x] d${i}`).join('\n');
		const preview = buildPreview({ type: 'todo', body });
		expect(preview.kind === 'todo' && preview.open.length + preview.done.length).toBe(5);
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

	it('highlights the first image and describes the next ones with alt text', () => {
		const preview = buildPreview({
			type: 'note',
			body: '![cat](memo://attachments/1)\n\ndescription\n\n![dog](memo://attachments/2)'
		});
		expect(preview).toMatchObject({
			image: { src: 'memo://attachments/1', alt: 'cat' },
			lines: [{ text: 'description' }, { text: 'dog' }]
		});
		expect(JSON.stringify(preview)).not.toContain('"text":"cat"');
	});
});

describe('Note ↔ TODO list conversion', () => {
	it('turns all lists into checkboxes and keeps the content', () => {
		expect(toTaskLists('Intro\n\n1. a\n2. b\n   - c')).toBe('Intro\n\n- [ ] a\n- [ ] b\n  - [ ] c');
	});

	it('turns checkboxes back into bullets, keeping the star and due date', () => {
		const plain = toPlainLists('- [ ] ★ a [remind:2027-01-15 09:30]\n- [x] b');
		expect(plain).toBe('- ★ a [remind:2027-01-15 09:30]\n- b');
		expect(toTaskLists(plain)).toBe('- [ ] ★ a [remind:2027-01-15 09:30]\n- [ ] b');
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
