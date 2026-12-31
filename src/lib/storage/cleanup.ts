import { attachmentRefs } from '../markdown/attachments.ts';
import type {
	AttachmentRecord,
	AttachmentStore,
	MediaResolver,
	NoteStore
} from '../platform/types.ts';

/**
 * Deletes those attachments among `candidates` that no note references anymore. Returns them, so
 * that the deletion can be undone.
 */
export async function deleteUnreferenced(
	candidates: Iterable<string>,
	notes: NoteStore,
	attachments: AttachmentStore,
	media?: MediaResolver
): Promise<AttachmentRecord[]> {
	const unused = new Set(candidates);
	const deleted: AttachmentRecord[] = [];
	if (!unused.size) return deleted;
	const { notes: all, errors } = await notes.list();
	// An unreadable note may reference an attachment, so in that case nothing is deleted.
	if (errors.length) return deleted;
	for (const note of all) {
		for (const ref of attachmentRefs(note.body)) unused.delete(ref.id);
	}
	for (const id of unused) {
		// A damaged record cannot be brought back, but must not stop the deletion.
		const record = await attachments.get(id).catch(() => null);
		media?.release(id);
		await attachments.delete(id);
		if (record) deleted.push(record);
	}
	return deleted;
}
