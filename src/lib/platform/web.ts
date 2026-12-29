import { attachmentStore } from '../storage/attachments.ts';
import { noteStore } from '../storage/notes.ts';
import type {
	AttachmentRecord,
	FilePicker,
	MediaKind,
	MediaResolver,
	MediaState,
	PickedFile
} from './types.ts';

export { attachmentStore, noteStore };

const ACCEPT: Record<MediaKind, { description: string; extensions: string[] }> = {
	image: {
		description: 'Images',
		extensions: ['.png', '.jpg', '.jpeg', '.gif', '.webp', '.avif', '.svg']
	},
	audio: { description: 'Audio recordings', extensions: ['.mp3', '.wav', '.ogg', '.m4a', '.webm'] },
	video: { description: 'Video recordings', extensions: ['.mp4', '.webm', '.ogv', '.mov'] }
};

function pickWithInput(kind: MediaKind): Promise<PickedFile | null> {
	return new Promise((resolve) => {
		const input = document.createElement('input');
		input.type = 'file';
		input.accept = `${kind}/*`;
		input.hidden = true;
		const finish = (file: File | undefined) => {
			input.remove();
			resolve(file ? { file, handle: null } : null);
		};
		input.addEventListener('change', () => finish(input.files?.[0]));
		input.addEventListener('cancel', () => finish(undefined));
		document.body.append(input);
		input.click();
	});
}

let handlesBlocked = false;

/**
 * Electron (e.g. the browser built into VS Code) shows the File System Access API dialog
 * but refuses to read the chosen file, so there we save copies right away.
 */
const canUseHandles = () =>
	!!window.showOpenFilePicker && !handlesBlocked && !/\bElectron\//.test(navigator.userAgent);

export const filePicker: FilePicker = {
	async pick(kind) {
		if (!canUseHandles()) return pickWithInput(kind);
		try {
			const [handle] = await window.showOpenFilePicker!({
				types: [
					{
						description: ACCEPT[kind].description,
						accept: { [`${kind}/*`]: ACCEPT[kind].extensions }
					}
				]
			});
			return { file: await handle.getFile(), handle };
		} catch (error) {
			if (!(error instanceof DOMException)) throw error;
			if (error.name === 'AbortError') return null;
			if (error.name !== 'NotAllowedError') throw error;
			// A second dialog cannot be opened without another click from the user.
			handlesBlocked = true;
			throw new Error(
				'the browser does not allow reading the file; select it again and a copy will be saved',
				{ cause: error }
			);
		}
	}
};

/** Saves a reference to the file, or a local copy when that is not possible. */
export async function saveAttachment({ file, handle }: PickedFile): Promise<AttachmentRecord> {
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
	await attachmentStore.put(record);
	return record;
}

const urls = new Map<string, { url: string; version: number }>();

function objectUrl(id: string, blob: Blob, version: number) {
	const cached = urls.get(id);
	if (cached?.version === version) return cached.url;
	if (cached) URL.revokeObjectURL(cached.url);
	const url = URL.createObjectURL(blob);
	urls.set(id, { url, version });
	return url;
}

async function resolveRecord(record: AttachmentRecord): Promise<MediaState> {
	const ready = (blob: Blob, version: number): MediaState => ({
		status: 'ready',
		url: objectUrl(record.id, blob, version),
		mimeType: record.mimeType,
		name: record.name
	});
	if (record.source === 'copy') return ready(record.blob, 0);

	const { handle } = record;
	const permission = (await handle.queryPermission?.({ mode: 'read' })) ?? 'granted';
	if (permission !== 'granted') {
		return {
			status: 'permission',
			name: record.name,
			request: async () => {
				await handle.requestPermission?.({ mode: 'read' });
				return resolveRecord(record);
			}
		};
	}
	try {
		const file = await handle.getFile();
		return ready(file, file.lastModified);
	} catch (error) {
		if (!(error instanceof DOMException)) throw error;
		return {
			status: 'error',
			message: `Cannot read the file “${record.name}” - it may have been moved or deleted.`
		};
	}
}

export const mediaResolver: MediaResolver = {
	async resolve(id) {
		const record = await attachmentStore.get(id);
		return record
			? resolveRecord(record)
			: { status: 'error', message: 'The attachment is not on this device.' };
	},
	release(id) {
		const cached = urls.get(id);
		if (cached) URL.revokeObjectURL(cached.url);
		urls.delete(id);
	}
};
