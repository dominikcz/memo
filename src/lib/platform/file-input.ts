/** Choosing files with the dialog every browser has; it gives their contents, not a reference. */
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

export async function pickWithInput(kind: MediaKind): Promise<PickedFile | null> {
	const [file] = await openFileDialog({ accept: `${kind}/*` });
	return file ? { file, handle: null } : null;
}
