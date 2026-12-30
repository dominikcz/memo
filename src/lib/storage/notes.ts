import type { IDBPTransaction } from 'idb';
import { InvalidNoteError, parseNote, type Note } from '../domain/note.ts';
import type { NoteStore } from '../platform/types.ts';
import { openMemoDB, type MemoDB } from './db.ts';

/** Runs `work` in one transaction, which is rolled back when anything in it fails. */
async function atomically<T>(work: (notes: NotesInTransaction) => Promise<T>): Promise<T> {
	const transaction = (await openMemoDB()).transaction('notes', 'readwrite');
	try {
		const result = await work(transaction.store);
		await transaction.done;
		return result;
	} catch (error) {
		// The same failure also rejects `done`; `error` is the one to report.
		transaction.done.catch(() => undefined);
		try {
			transaction.abort();
		} catch {
			// The database has ended the transaction by itself already.
		}
		throw error;
	}
}

type NotesInTransaction = IDBPTransaction<MemoDB, ['notes'], 'readwrite'>['store'];

export const noteStore: NoteStore = {
	async list() {
		const records = await (await openMemoDB()).getAll('notes');
		const notes: Note[] = [];
		const errors: string[] = [];
		for (const record of records) {
			try {
				notes.push(parseNote(record));
			} catch (error) {
				if (!(error instanceof InvalidNoteError)) throw error;
				errors.push(error.message);
			}
		}
		return { notes, errors };
	},
	async get(id) {
		const record = await (await openMemoDB()).get('notes', id);
		return record === undefined ? null : parseNote(record);
	},
	async save(note) {
		await (await openMemoDB()).put('notes', parseNote(note));
	},
	async delete(id) {
		await (await openMemoDB()).delete('notes', id);
	},
	async saveAll(notes) {
		await atomically(async (store) => {
			for (const note of notes) await store.put(parseNote(note));
		});
	},
	update(ids, change) {
		return atomically(async (store) => {
			const before: Note[] = [];
			for (const id of ids) {
				const record = await store.get(id);
				if (record === undefined) continue;
				const note = parseNote(record);
				before.push(note);
				const next = change(note);
				if (next) await store.put(parseNote(next));
				else await store.delete(id);
			}
			return before;
		});
	}
};
