import { describe, expect, it } from 'vitest';
import { emptyDraft, type Note } from '../domain/note.ts';
import type { AttachmentStore, NoteStore } from '../platform/types.ts';
import { duplicate, purgeTrash, removeLabel } from './note-actions.ts';

const DAY = 24 * 60 * 60 * 1000;

const note = (id: string, fields: Partial<Note> = {}): Note => ({
	...emptyDraft(),
	id,
	title: id,
	createdAt: 0,
	updatedAt: 0,
	archived: false,
	deletedAt: null,
	...fields
});

function memory(...initial: Note[]) {
	const records = new Map(initial.map((record) => [record.id, record]));
	const removed: string[] = [];
	const notes: NoteStore = {
		list: () => Promise.resolve({ notes: [...records.values()], errors: [] }),
		get: (id) => Promise.resolve(records.get(id) ?? null),
		save: (record) => Promise.resolve(void records.set(record.id, record)),
		delete: (id) => Promise.resolve(void records.delete(id)),
		saveAll: (list) => Promise.resolve(list.forEach((record) => records.set(record.id, record))),
		update(ids, change) {
			const before = ids.flatMap((id) => records.get(id) ?? []);
			for (const record of before) {
				const next = change(record);
				if (next) records.set(record.id, next);
				else records.delete(record.id);
			}
			return Promise.resolve(before);
		}
	};
	const attachments: AttachmentStore = {
		put: () => Promise.resolve(),
		get: () => Promise.resolve(null),
		delete: (id) => Promise.resolve(void removed.push(id)),
		ids: () => Promise.resolve([])
	};
	return { notes, attachments, records, removed };
}

describe('Note actions', () => {
	it('duplicates with numbered titles, keeping the order of the originals', async () => {
		const { notes } = memory(note('a', { title: 'Plan' }), note('b', { title: 'Plan (copy)' }));
		const copies = await duplicate(notes, ['a', 'b']);

		expect(copies.map((copy) => copy.title)).toEqual(['Plan (copy 2)', 'Plan (copy 3)']);
		expect(copies[0].createdAt).toBeGreaterThan(copies[1].createdAt);
		expect(new Set(copies.map((copy) => copy.id)).size).toBe(2);
	});

	it('undoes only what an action changed, keeping what was written since', async () => {
		const { notes, records } = memory(note('a', { labels: ['Old', 'Home'], color: 'red' }));
		const undo = await removeLabel(notes, 'Old');
		const changed = records.get('a')!;
		records.set('a', { ...changed, title: 'Edited', labels: [...changed.labels, 'New'] });
		await undo();

		expect(records.get('a')).toMatchObject({ title: 'Edited', color: 'red' });
		expect(records.get('a')!.labels).toEqual(['Home', 'New', 'Old']);
	});

	it('purges only old trash, with the attachments nothing else uses', async () => {
		const shared = '![a](memo://attachments/shared)';
		const { notes, attachments, records, removed } = memory(
			note('old', {
				deletedAt: Date.now() - 8 * DAY,
				body: `${shared} ![b](memo://attachments/own)`
			}),
			note('recent', { deletedAt: Date.now() - DAY }),
			note('kept', { body: shared })
		);

		expect((await purgeTrash(7, notes, attachments)).count).toBe(1);
		expect([...records.keys()]).toEqual(['recent', 'kept']);
		expect(removed).toEqual(['own']);
	});
});
