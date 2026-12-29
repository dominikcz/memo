import type { Note } from '../domain/note.ts';
import { noteStore } from '../platform/web.ts';
import { notices } from './notices.svelte.ts';

/** The last loaded list; thanks to it, returning from the editor does not flash an empty screen. */
class NoteList {
	items = $state.raw<Note[] | null>(null);

	async refresh() {
		try {
			const { notes, errors } = await noteStore.list();
			this.items = notes;
			if (errors.length) {
				notices.error(`Skipped damaged notes (${errors.length}): ${errors[0]}`);
			}
		} catch (error) {
			notices.error('Failed to load notes from device storage', error);
		}
	}
}

export const noteList = new NoteList();
