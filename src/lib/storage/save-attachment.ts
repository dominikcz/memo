import type { AttachmentRecord, AttachmentStore, PickedFile } from '../platform/types.ts';

/** Saves a reference to the file, or a local copy when that is not possible. */
export async function saveAttachment(
	{ file, handle }: PickedFile,
	store: AttachmentStore
): Promise<AttachmentRecord> {
	const meta = {
		id: crypto.randomUUID(),
		name: file.name || 'file',
		mimeType: file.type,
		size: file.size,
		createdAt: Date.now()
	};
	const record: AttachmentRecord = handle
		? { ...meta, source: 'handle', handle }
		: { ...meta, source: 'copy', blob: file };
	await store.put(record);
	return record;
}
