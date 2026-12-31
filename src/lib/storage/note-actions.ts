/**
 * Operations on stored notes that the list and the editor share. Each one reads the notes again,
 * so that it never overwrites a newer version with the one shown on screen, and changes all of
 * them or none.
 */
import { copyTitle, normalizeLabels, type Note, type NoteStatus } from '../domain/note.ts';
import { copyWords } from '../i18n.ts';
import { attachmentRefs } from '../markdown/attachments.ts';
import type { AttachmentStore, MediaResolver, NoteStore } from '../platform/types.ts';
import { deleteUnreferenced } from './cleanup.ts';

const DAY = 24 * 60 * 60 * 1000;

/** Takes a stored action back. */
export type Undo = () => Promise<unknown>;

/** Takes back what a change did to a note, keeping what has been written since. */
function revert(note: Note, before: Note, after: Note): Note {
	const added = after.labels.filter((label) => !before.labels.includes(label));
	const removed = before.labels.filter((label) => !after.labels.includes(label));
	return {
		...note,
		color: note.color === after.color ? before.color : note.color,
		archived: note.archived === after.archived ? before.archived : note.archived,
		deletedAt: note.deletedAt === after.deletedAt ? before.deletedAt : note.deletedAt,
		updatedAt: note.updatedAt === after.updatedAt ? before.updatedAt : note.updatedAt,
		labels:
			JSON.stringify(note.labels) === JSON.stringify(after.labels)
				? before.labels
				: normalizeLabels([...note.labels.filter((label) => !added.includes(label)), ...removed])
	};
}

/** Applies `change` to the notes and returns how to undo it. */
async function revertible(
	store: NoteStore,
	ids: readonly string[],
	change: (note: Note) => Partial<Note>
): Promise<Undo> {
	const changed = new Map<string, { before: Note; after: Note }>();
	await store.update(ids, (note) => {
		const after = { ...note, ...change(note) };
		changed.set(note.id, { before: note, after });
		return after;
	});
	return () =>
		store.update([...changed.keys()], (note) => {
			const { before, after } = changed.get(note.id)!;
			return revert(note, before, after);
		});
}

/** Archiving and the trash leave `updatedAt` alone: the content does not change. */
export const setStatus = (store: NoteStore, ids: readonly string[], status: Partial<NoteStatus>) =>
	revertible(store, ids, () => status);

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

/** Changes every note that `affected` picks, those in the archive and the trash too. */
async function changeAll(
	store: NoteStore,
	affected: (note: Note) => boolean,
	change: (note: Note) => Partial<Note>
): Promise<Undo> {
	const ids = (await store.list()).notes.filter(affected).map((note) => note.id);
	return revertible(store, ids, (note) => ({ ...change(note), updatedAt: Date.now() }));
}

/** Renaming to a label that exists merges the two. */
export const renameLabel = (store: NoteStore, from: string, to: string) =>
	changeAll(
		store,
		(note) => note.labels.includes(from),
		(note) => ({
			labels: normalizeLabels(note.labels.map((label) => (label === from ? to : label)))
		})
	);

export const removeLabel = (store: NoteStore, label: string) =>
	changeAll(
		store,
		(note) => note.labels.includes(label),
		(note) => ({ labels: note.labels.filter((other) => other !== label) })
	);

export const removeColor = (store: NoteStore, color: string) =>
	changeAll(
		store,
		(note) => note.color === color,
		() => ({ color: null })
	);

/** Copies go to the top of the list, in the order of the originals. */
export async function duplicate(store: NoteStore, ids: readonly string[]): Promise<Note[]> {
	const { notes } = await store.list();
	const byId = new Map(notes.map((note) => [note.id, note]));
	const taken = new Set(notes.map((note) => note.title));
	const words = copyWords();
	const now = Date.now();
	const copies = ids.flatMap((id, index): Note[] => {
		const note = byId.get(id);
		if (!note) return [];
		const title = copyTitle(note.title, taken, words);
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
): Promise<Undo> {
	const removed = await notes.update(ids, () => null);
	const used = removed.flatMap((note) => attachmentRefs(note.body).map((ref) => ref.id));
	const deleted = await deleteUnreferenced(used, notes, attachments, media);
	return async () => {
		// Attachments first, so that no note is ever without them.
		for (const record of deleted) await attachments.put(record);
		await notes.saveAll(removed);
	};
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
): Promise<{ count: number; undo: Undo }> {
	const expired = expiredNotes((await notes.list()).notes, days).map((note) => note.id);
	const undo = await deleteForever(expired, notes, attachments, media);
	return { count: expired.length, undo };
}
