/** Choosing files with the dialog every browser has; it gives their contents, not a reference. */
import { onAndroid } from './browser.ts';
import { mimeFromName } from '../domain/files.ts';
import { m } from '../paraglide/messages.js';
import type { MediaKind, PickedFile } from './types.ts';

export function openFileDialog(options: { accept?: string; multiple?: boolean }): Promise<File[]> {
	return new Promise((resolve) => {
		const input = Object.assign(document.createElement('input'), options);
		input.type = 'file';
		input.hidden = true;
		const finish = () => {
			input.remove();
			resolve([...(input.files ?? [])]);
		};
		input.addEventListener('change', finish);
		input.addEventListener('cancel', finish);
		document.body.append(input);
		input.click();
	});
}

/**
 * Android knows some sounds only as files of an unknown type, also `.weba`, the recordings of Memo,
 * and lets the user choose nothing but what was asked for.
 */
export const asksForUnknown = (kind: MediaKind) => kind === 'audio' && onAndroid();

/** The file with the type its name tells where the system gave one of another kind. */
export function withTypeOf(kind: MediaKind, file: File): File {
	const type = mimeFromName(file.name);
	if (file.type.startsWith(`${kind}/`) || !type.startsWith(`${kind}/`)) return file;
	return new File([file], file.name, { type, lastModified: file.lastModified });
}

/** The chosen file, unless it is something else than was asked for. */
export function checkChosen(kind: MediaKind, chosen: File): File {
	const file = withTypeOf(kind, chosen);
	if (kind === 'audio' && !file.type.startsWith('audio/')) throw new Error(m['media.not_audio']());
	return file;
}

function acceptFor(kind: MediaKind) {
	if (asksForUnknown(kind)) return 'audio/*,application/ogg,application/octet-stream';
	// Firefox on Windows does not count `.weba` among sounds, though it records and plays them.
	return kind === 'audio' ? 'audio/*,.weba' : `${kind}/*`;
}

export async function pickWithInput(kind: MediaKind): Promise<PickedFile | null> {
	const [chosen] = await openFileDialog({ accept: acceptFor(kind) });
	return chosen ? { file: checkChosen(kind, chosen), handle: null } : null;
}
