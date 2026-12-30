import { describe, expect, it } from 'vitest';
import { emptyDraft, type Note } from '../domain/note.ts';
import { exportFiles } from './export.ts';

const note = (title: string, fields: Partial<Note> = {}): Note => ({
	...emptyDraft(),
	id: title,
	title,
	createdAt: 0,
	updatedAt: 0,
	archived: false,
	deletedAt: null,
	...fields
});

const read = (data: Uint8Array) => new TextDecoder().decode(data);

describe('Export', () => {
	it('keeps the metadata and points the attachments at the exported files', () => {
		const files = exportFiles(
			[
				note('Trip: day 1?', {
					body: '![map](memo://attachments/1)\n\n- [ ] a',
					labels: ['Work'],
					color: 'red',
					important: true,
					remindAt: '2027-01-15 09:30'
				})
			],
			new Map([['1', { name: 'my map (1).png', data: new Uint8Array([1]) }]])
		);

		expect(files.map((file) => file.name)).toEqual(['Trip- day 1-.md', 'media/my map (1).png']);
		expect(read(files[0].data)).toBe(
			'---\nlabels: ["Work"]\ncolor: red\nimportant: true\nremind: "2027-01-15 09:30"\n---\n\n' +
				'# Trip: day 1?\n\n![map](media/my%20map%20%281%29.png)\n\n- [ ] a\n'
		);
	});

	it('gives notes with the same or no title different files', () => {
		const files = exportFiles([note('A'), note('a'), note(''), note('')], new Map());

		expect(files.map((file) => file.name)).toEqual(['A.md', 'a (2).md', 'note.md', 'note (2).md']);
	});
});
