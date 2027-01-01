/** Passing content out of the app: the share sheet, the clipboard and the Downloads folder. */
import { FileSharer } from '@capgo/capacitor-file-sharer';
import { Printer } from '@capgo/capacitor-printer';
import { Filesystem } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
import { webTransfer } from '../transfer.ts';
import type { SharedContent, ShareOutcome, Transfer } from '../types.ts';
import { base64, writeOutgoing } from './files.ts';

async function share({ title, text, files }: SharedContent): Promise<ShareOutcome> {
	const uris: string[] = [];
	for (const file of files) uris.push(await writeOutgoing(file));
	try {
		await Share.share({ title, text, files: uris.length ? uris : undefined });
	} catch (error) {
		if (error instanceof Error && /cancell?ed/i.test(error.message)) {
			return { result: 'cancelled', unsent: [] };
		}
		throw error;
	}
	return { result: 'shared', unsent: [] };
}

/** The old way, for web views that do not let a page write to the clipboard by itself. */
function copyByCommand({ html, text }: { html: string; text: string }) {
	let copied = false;
	const fill = (event: ClipboardEvent) => {
		event.preventDefault();
		event.clipboardData?.setData('text/html', html);
		event.clipboardData?.setData('text/plain', text);
		copied = true;
	};
	document.addEventListener('copy', fill, { once: true, capture: true });
	document.execCommand('copy');
	document.removeEventListener('copy', fill, { capture: true });
	return copied;
}

export const nativeTransfer: Transfer = {
	share,
	sharesAnyFile: () => true,
	async copy(content) {
		try {
			await webTransfer.copy(content);
		} catch (error) {
			if (!copyByCommand(content)) throw error;
		}
	},
	// A web view ignores `window.print`, and the share sheet offers printing only to some apps.
	async print(picture) {
		const data = await base64(picture);
		await Printer.printBase64({ name: picture.name, data, mimeType: picture.type });
	},
	async save(files) {
		for (const file of files) {
			const path = await writeOutgoing(file);
			const saveFile = () =>
				FileSharer.save({
					filename: file.name,
					path,
					// By a more exact one, Android would put pictures and recordings in other folders.
					contentType: 'application/octet-stream',
					android: { saveDirectory: 'downloads' }
				});
			try {
				await saveFile();
			} catch (error) {
				// Android 9 and older want to be asked first; newer ones answer without a question.
				const { publicStorage } = await Filesystem.requestPermissions();
				if (publicStorage !== 'granted') throw error;
				await saveFile();
			}
		}
	}
};
