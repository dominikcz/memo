import { describe, expect, it } from 'vitest';
import { emptyDraft, type Note } from '../domain/note.ts';
import type { NoteStore } from '../platform/types.ts';
import { noteWriter } from './note-writer.ts';

/** Keeps every written record; the first `failures` writes are rejected. */
function memoryStore(failures = 0) {
	const written: Note[] = [];
	const deleted: string[] = [];
	const store: NoteStore = {
		list: () => Promise.resolve({ notes: written, errors: [] }),
		get: () => Promise.resolve(null),
		async save(note) {
			// Earlier writes take longer, so only the queue can keep them in order.
			await new Promise((done) => setTimeout(done, note.title === 'first' ? 20 : 0));
			if (failures-- > 0) throw new Error('quota');
			written.push(note);
		},
		delete: (id) => Promise.resolve(void deleted.push(id)),
		saveAll: () => Promise.reject(new Error('not used by the writer')),
		update: () => Promise.reject(new Error('not used by the writer'))
	};
	return { store, written, deleted };
}

const draft = (title: string) => ({ ...emptyDraft(), title });

describe('Note writer', () => {
	it('writes in order and keeps one id and creation time', async () => {
		const { store, written } = memoryStore();
		const writer = noteWriter(store, null);
		const writes = [writer.save(draft('first')), writer.save(draft('second'))];
		expect(writer.busy).toBe(true);
		await Promise.all(writes);

		expect(written.map((note) => note.title)).toEqual(['first', 'second']);
		expect(written[1]).toMatchObject({ id: written[0].id, createdAt: written[0].createdAt });
		expect(writer.busy).toBe(false);
	});

	it('goes on after a failed write', async () => {
		const { store, written } = memoryStore(1);
		const writer = noteWriter(store, null);
		const failed = writer.save(draft('first'));
		const next = writer.save(draft('second'));

		await expect(failed).rejects.toThrow('quota');
		await next;
		expect(written.map((note) => note.title)).toEqual(['second']);
	});

	it('keeps the archive and trash state through later saves', async () => {
		const { store, written } = memoryStore();
		const writer = noteWriter(store, null);
		await writer.save(draft('a'));
		await writer.setStatus({ deletedAt: 5 });
		await writer.save(draft('b'));

		expect(written.at(-1)).toMatchObject({ title: 'b', archived: false, deletedAt: 5 });
	});

	it('deletes the note after the writes that are still pending', async () => {
		const { store, written, deleted } = memoryStore();
		const writer = noteWriter(store, null);
		void writer.save(draft('first'));
		await writer.delete();

		expect(deleted).toEqual([written[0].id]);
		expect(writer.note).toBeNull();
	});
});
