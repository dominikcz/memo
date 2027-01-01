/** Notes as read from the storage of any platform, where they still have to be checked. */
import { InvalidNoteError, parseNote, type Note } from '../domain/note.ts';
import { m } from '../paraglide/messages.js';

const describe = (error: InvalidNoteError) => m['errors.invalid_field']({ field: error.field });

/** The valid notes, and descriptions of the records that are not. */
export function readNotes(records: readonly unknown[]): { notes: Note[]; errors: string[] } {
	const notes: Note[] = [];
	const errors: string[] = [];
	for (const record of records) {
		try {
			notes.push(parseNote(record));
		} catch (error) {
			if (!(error instanceof InvalidNoteError)) throw error;
			errors.push(describe(error));
		}
	}
	return { notes, errors };
}

export function readNote(record: unknown): Note {
	try {
		return parseNote(record);
	} catch (error) {
		if (!(error instanceof InvalidNoteError)) throw error;
		throw new Error(describe(error), { cause: error });
	}
}
