import type { Note } from '../domain/note.ts';
import { m } from '../paraglide/messages.js';
import { platform } from '../platform/registry.ts';
import { notices } from './notices.svelte.ts';
import { protectData } from './protect.ts';

/** The last loaded list; thanks to it, returning from the editor does not flash an empty screen. */
class NoteList {
	items = $state.raw<Note[] | null>(null);

	/**
	 * Shows a change to some notes before it is stored, `null` removing one. Returns how to put
	 * them back on screen.
	 */
	preview(ids: readonly string[], change: (note: Note) => Note | null): () => void {
		const wanted = new Set(ids);
		const before = new Map(
			this.items?.filter((note) => wanted.has(note.id)).map((note) => [note.id, note])
		);
		this.items =
			this.items?.flatMap((note) => (wanted.has(note.id) ? (change(note) ?? []) : note)) ?? null;
		return () => {
			if (!this.items) return;
			const shown = new Set(this.items.map((note) => note.id));
			this.items = [
				...this.items.map((note) => before.get(note.id) ?? note),
				...[...before.values()].filter((note) => !shown.has(note.id))
			];
		};
	}

	async refresh() {
		try {
			const { notes, errors } = await platform().notes.list();
			this.items = notes;
			if (notes.length) void protectData();
			if (errors.length) {
				notices.error(m['errors.damaged_notes']({ count: errors.length, reason: errors[0] }));
			}
		} catch (error) {
			notices.error(m['errors.load_notes'](), error);
		}
	}
}

export const noteList = new NoteList();
