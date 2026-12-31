import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { emptyDraft, InvalidNoteError, type Note } from '../domain/note.ts';
import { noteStore } from './notes.ts';

const note = (id: string): Note => ({
	...emptyDraft(),
	id,
	title: id,
	createdAt: 0,
	updatedAt: 0,
	archived: false,
	deletedAt: null
});

/** Passes the types but not the validation on the way into the database. */
const broken = (record: Note): Note => ({ ...record, title: 1 as unknown as string });

const titles = async () => (await noteStore.list()).notes.map((record) => record.title);

describe('Note store', () => {
	beforeEach(async () => {
		await noteStore.update(['a', 'b', 'c'], () => null);
		await noteStore.saveAll([note('a'), note('b')]);
	});

	it('changes and deletes the notes and returns them as they were', async () => {
		const before = await noteStore.update(['a', 'missing', 'b'], (record) =>
			record.id === 'a' ? null : { ...record, title: 'changed' }
		);

		expect(before.map((record) => record.title)).toEqual(['a', 'b']);
		expect(await titles()).toEqual(['changed']);
	});

	it('leaves every note as it was when one of the changes fails', async () => {
		const change = noteStore.update(['a', 'b'], (record) =>
			record.id === 'a' ? null : broken(record)
		);

		await expect(change).rejects.toThrow(InvalidNoteError);
		expect(await titles()).toEqual(['a', 'b']);
	});

	it('opens the database again after the browser has dropped the connection', async () => {
		vi.spyOn(IDBDatabase.prototype, 'transaction').mockImplementationOnce(function (
			this: IDBDatabase,
			...args
		) {
			this.close();
			return this.transaction(...args);
		});

		await noteStore.saveAll([note('c')]);
		expect(await titles()).toEqual(['a', 'b', 'c']);
	});

	it('saves none of the notes when one of them fails', async () => {
		await expect(noteStore.saveAll([note('c'), broken(note('a'))])).rejects.toThrow(
			InvalidNoteError
		);
		expect(await titles()).toEqual(['a', 'b']);
	});
});
