/** Recordings that not every browser can play as they are; see `domain/webm.ts`. */
import { isWebm, markSound, unmarkedSound } from '../domain/webm.ts';
import type { AttachmentStore, MediaResolver, MediaState } from '../platform/types.ts';

/** Enough to come across the first piece of sound, so that a large file is rarely read for it. */
const HEAD = 1024 * 1024;

const bytesOf = async (blob: Blob) => new Uint8Array(await blob.arrayBuffer());

/** The same recording with its sound marked; `null` when there is nothing to repair. */
export async function repaired(recording: Blob): Promise<Blob | null> {
	const head = await bytesOf(recording.slice(0, HEAD));
	if (!isWebm(head) || unmarkedSound(head)?.length === 0) return null;
	const data = recording.size > HEAD ? await bytesOf(recording) : head;
	const flags = unmarkedSound(data);
	if (!flags?.length) return null;
	markSound(data, flags);
	return new Blob([data], { type: recording.type });
}

/**
 * For a recording stored before and found not to play. A file that was only linked is left alone,
 * and a repaired copy takes its place. `null` when this was not what is wrong with it.
 */
export async function repairStored(
	id: string,
	attachments: AttachmentStore,
	media: MediaResolver
): Promise<MediaState | null> {
	const record = await attachments.get(id);
	if (!record) return null;
	const blob = await repaired(record.source === 'copy' ? record.blob : await media.read(id));
	if (!blob) return null;
	const { name, mimeType, size, createdAt } = record;
	await attachments.put({ id, name, mimeType, size, createdAt, source: 'copy', blob });
	media.release(id);
	return media.resolve(id);
}
