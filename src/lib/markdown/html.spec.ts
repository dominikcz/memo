import { describe, expect, it } from 'vitest';
import { emptyDraft, type Note } from '../domain/note.ts';
import { shareHtml } from './html.ts';

const note = (fields: Partial<Note>): Note => ({
	...emptyDraft(),
	id: 'a',
	createdAt: 0,
	updatedAt: 0,
	archived: false,
	deletedAt: null,
	...fields
});

const html = (...notes: Partial<Note>[]) => shareHtml(notes.map(note), () => 'then');

describe('Formatted text', () => {
	it('shows tasks with boxes and due dates for a reader', () => {
		const result = html({
			title: 'Shop',
			important: true,
			body: '- [ ] milk [remind:2027-01-15 09:30]\n- [x] bread [done:2027-01-01 10:00:00.000]'
		});

		expect(result).toContain('<h1>★ Shop</h1>');
		expect(result).toContain('<li style="list-style-type:none">☐ milk (due then)</li>');
		expect(result).toContain('<li style="list-style-type:none">☑ bread</li>');
		expect(result).not.toContain('<input');
	});

	it('names the attachments, which do not come along', () => {
		const result = html({
			body: '![map](memo://attachments/1) and [voice.weba](memo://attachments/2)'
		});

		expect(result).toContain('📎 map and 📎 voice.weba');
		expect(result).not.toContain('memo:');
	});

	it('keeps HTML of a note as text and draws the lines of tables', () => {
		const result = html({ body: '<img src=x onerror=alert(1)>' }, { body: '| a |\n| - |\n| b |' });

		expect(result).not.toContain('<img');
		expect(result).toContain('&lt;img');
		expect(result).toContain('<hr />');
		expect(result).toContain('<table border="1"');
	});
});
