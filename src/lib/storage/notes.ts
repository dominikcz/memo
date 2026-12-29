import { InvalidNoteError, parseNote, type Note } from '../domain/note.ts';
import type { NoteStore } from '../platform/types.ts';
import { openMemoDB } from './db.ts';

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
	}
};
