import type { AttachmentRecord, AttachmentStore, PickedFile } from '../platform/types.ts';
import { repaired } from './recordings.ts';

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
	const better = await repaired(file);
	const record: AttachmentRecord =
		handle && !better
			? { ...meta, source: 'handle', handle }
			: { ...meta, source: 'copy', blob: better ?? file };
	await store.put(record);
	return record;
}
