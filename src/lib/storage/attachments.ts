import type { AttachmentRecord, AttachmentStore } from '../platform/types.ts';
import { openMemoDB } from './db.ts';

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
	if (!valid) throw new Error('Damaged attachment record');
	return record as unknown as AttachmentRecord;
}

export const attachmentStore: AttachmentStore = {
	async put(record) {
		await (await openMemoDB()).put('attachments', record);
	},
	async get(id) {
		const record = await (await openMemoDB()).get('attachments', id);
		return record === undefined ? null : parseAttachment(record);
	},
	async delete(id) {
		await (await openMemoDB()).delete('attachments', id);
	}
};
