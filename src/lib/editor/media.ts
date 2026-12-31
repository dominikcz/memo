import { attachmentUrl } from '../markdown/attachments.ts';
import type { TodoMedia } from '../markdown/todo.ts';
import { m } from '../paraglide/messages.js';
import type { MediaKind, PickedFile } from '../platform/types.ts';
import { platform } from '../platform/registry.ts';
import { notices } from '../state/notices.svelte.ts';
import { saveAttachment } from '../storage/save-attachment.ts';

/** Stores the file and describes how to reference it from Markdown. */
export async function attach(kind: MediaKind, picked: PickedFile): Promise<TodoMedia> {
	const record = await saveAttachment(picked, platform().attachments);
	const image = kind === 'image';
	return {
		url: attachmentUrl(record.id),
		name: image ? record.name.replace(/\.[^.]+$/, '') : record.name,
		image
	};
}

/** `null` when nothing was chosen or storing failed; failures are reported to the user. */
export async function pickAttachment(kind: MediaKind): Promise<TodoMedia | null> {
	try {
		const picked = await platform().files.pick(kind);
		return picked ? await attach(kind, picked) : null;
	} catch (error) {
		notices.error(m['errors.attach_file'](), error);
		return null;
	}
}

export const imageFiles = (files: FileList | undefined) =>
	[...(files ?? [])].filter((file) => file.type.startsWith('image/'));

/**
 * The pictures to attach from the clipboard. Spreadsheets and word processors put a picture of
 * the copied text beside it, and then the text is what is pasted.
 */
export function pastedImages(clipboard: DataTransfer | null): File[] {
	const html = clipboard?.getData('text/html');
	const { body } = new DOMParser().parseFromString(html ?? '', 'text/html');
	return body.textContent.trim() ? [] : imageFiles(clipboard?.files);
}
