/**
 * Operations on stored notes that the list and the editor share. Each one reads the notes again,
 * so that it never overwrites a newer version with the one shown on screen, and changes all of
 * them or none.
 */
import { copyTitle, normalizeLabels, type Note, type NoteStatus } from '../domain/note.ts';
import { attachmentRefs } from '../markdown/attachments.ts';
import type { AttachmentStore, MediaResolver, NoteStore } from '../platform/types.ts';
import { deleteUnreferenced } from './cleanup.ts';

const DAY = 24 * 60 * 60 * 1000;

/** Archiving and the trash leave `updatedAt` alone: the content does not change. */
export async function setStatus(
	store: NoteStore,
	ids: readonly string[],
	status: Partial<NoteStatus>
): Promise<void> {
	await store.update(ids, (note) => ({ ...note, ...status }));
}

export async function addLabels(
	store: NoteStore,
	ids: readonly string[],
	labels: readonly string[]
): Promise<void> {
	await store.update(ids, (note) => ({
		...note,
		labels: normalizeLabels([...note.labels, ...labels]),
		updatedAt: Date.now()
	}));
}

/** Copies go to the top of the list, in the order of the originals. */
export async function duplicate(store: NoteStore, ids: readonly string[]): Promise<Note[]> {
	const { notes } = await store.list();
	const byId = new Map(notes.map((note) => [note.id, note]));
	const taken = new Set(notes.map((note) => note.title));
	const now = Date.now();
	const copies = ids.flatMap((id, index): Note[] => {
		const note = byId.get(id);
		if (!note) return [];
		const title = copyTitle(note.title, taken);
		taken.add(title);
		return [
			{
				...note,
				id: crypto.randomUUID(),
				title,
				labels: [...note.labels],
				createdAt: now - index,
				updatedAt: now - index,
				deletedAt: null
			}
		];
	});
	await store.saveAll(copies);
	return copies;
}

/** Deletes the notes for good, together with the attachments nothing else uses. */
export async function deleteForever(
	ids: readonly string[],
	notes: NoteStore,
	attachments: AttachmentStore,
	media?: MediaResolver
): Promise<void> {
	const removed = await notes.update(ids, () => null);
	const used = removed.flatMap((note) => attachmentRefs(note.body).map((ref) => ref.id));
	await deleteUnreferenced(used, notes, attachments, media);
}

/** The notes that have been in the trash for at least `days`; `0` means everything in it. */
export function expiredNotes(notes: readonly Note[], days: number): Note[] {
	const cutoff = Date.now() - days * DAY;
	return notes.filter((note) => note.deletedAt !== null && note.deletedAt <= cutoff);
}

/** Empties the trash of notes deleted at least `days` ago; `0` empties it completely. */
export async function purgeTrash(
	days: number,
	notes: NoteStore,
	attachments: AttachmentStore,
	media?: MediaResolver
): Promise<number> {
	const expired = expiredNotes((await notes.list()).notes, days).map((note) => note.id);
	await deleteForever(expired, notes, attachments, media);
	return expired.length;
}
