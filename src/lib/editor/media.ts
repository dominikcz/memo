import { attachmentUrl } from '../markdown/attachments.ts';
import type { TodoMedia } from '../markdown/todo.ts';
import type { MediaKind, PickedFile } from '../platform/types.ts';
import { filePicker, saveAttachment } from '../platform/web.ts';
import { notices } from '../state/notices.svelte.ts';

/** Stores the file and describes how to reference it from Markdown. */
export async function attach(
	kind: MediaKind,
	picked: PickedFile,
	onattach: (id: string) => void
): Promise<TodoMedia> {
	const record = await saveAttachment(picked);
	onattach(record.id);
	const image = kind === 'image';
	return {
		url: attachmentUrl(record.id),
		name: image ? record.name.replace(/\.[^.]+$/, '') : record.name,
		image
	};
}

/** `null` when nothing was chosen or storing failed; failures are reported to the user. */
export async function pickAttachment(
	kind: MediaKind,
	onattach: (id: string) => void
): Promise<TodoMedia | null> {
	try {
		const picked = await filePicker.pick(kind);
		return picked ? await attach(kind, picked, onattach) : null;
	} catch (error) {
		notices.error('Failed to attach the file', error);
		return null;
	}
}

export const imageFiles = (files: FileList | undefined) =>
	[...(files ?? [])].filter((file) => file.type.startsWith('image/'));
