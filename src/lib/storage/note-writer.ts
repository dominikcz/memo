import type { Note, NoteDraft, NoteStatus } from '../domain/note.ts';
import type { NoteStore } from '../platform/types.ts';

/**
 * Writes successive versions of one note, one at a time, so that a slow write
 * never overtakes a newer one and a new note keeps a single id.
 */
export function noteWriter(store: NoteStore, original: Note | null) {
	let current = original;
	let queue: Promise<unknown> = Promise.resolve();
	let pending = 0;

	function run<T>(task: () => Promise<T>): Promise<T> {
		pending++;
		const result = queue.then(task).finally(() => pending--);
		queue = result.catch(() => undefined);
		return result;
	}

	return {
		/** The stored version, `null` while the note does not exist. */
		get note() {
			return current;
		},
		get busy() {
			return pending > 0;
		},
		save: (draft: NoteDraft) =>
			run(async () => {
				const now = Date.now();
				const record: Note = {
					...draft,
					id: current?.id ?? crypto.randomUUID(),
					createdAt: current?.createdAt ?? now,
					updatedAt: now,
					archived: current?.archived ?? false,
					deletedAt: current?.deletedAt ?? null
				};
				await store.save(record);
				current = record;
				return record;
			}),
		/** Archives, trashes or restores the stored note without touching its content. */
		setStatus: (status: Partial<NoteStatus>) =>
			run(async () => {
				if (!current) return;
				const record = { ...current, ...status };
				await store.save(record);
				current = record;
			}),
		delete: () =>
			run(async () => {
				if (current) await store.delete(current.id);
				current = null;
			})
	};
}
