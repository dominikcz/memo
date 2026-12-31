import { m } from '../paraglide/messages.js';
import type { AttachmentRecord, AttachmentStore } from '../platform/types.ts';
import { withDatabase } from './db.ts';

function parseAttachment(value: unknown): AttachmentRecord {
	const record = value as Partial<Record<string, unknown>> | null;
	const valid =
		typeof record?.id === 'string' &&
		typeof record.name === 'string' &&
		typeof record.mimeType === 'string' &&
		typeof record.size === 'number' &&
		typeof record.createdAt === 'number' &&
		((record.source === 'copy' && record.blob instanceof Blob) ||
			(record.source === 'handle' && typeof record.handle === 'object' && record.handle !== null));
	if (!valid) throw new Error(m['media.damaged']());
	return record as unknown as AttachmentRecord;
}

export const attachmentStore: AttachmentStore = {
	async put(record) {
		await withDatabase((db) => db.put('attachments', record));
	},
	async get(id) {
		const record = await withDatabase((db) => db.get('attachments', id));
		return record === undefined ? null : parseAttachment(record);
	},
	async delete(id) {
		await withDatabase((db) => db.delete('attachments', id));
	},
	ids: () => withDatabase((db) => db.getAllKeys('attachments'))
};
