import { attachmentRefs } from '../markdown/attachments.ts';
import type { AttachmentStore, MediaResolver, NoteStore } from '../platform/types.ts';

/** Deletes those attachments among `candidates` that no note references anymore. */
export async function deleteUnreferenced(
	candidates: Iterable<string>,
	notes: NoteStore,
	attachments: AttachmentStore,
	media?: MediaResolver
): Promise<void> {
	const unused = new Set(candidates);
	if (!unused.size) return;
	const { notes: all, errors } = await notes.list();
	// An unreadable note may reference an attachment, so in that case nothing is deleted.
	if (errors.length) return;
	for (const note of all) {
		for (const ref of attachmentRefs(note.body)) unused.delete(ref.id);
	}
	for (const id of unused) {
		media?.release(id);
		await attachments.delete(id);
	}
}
