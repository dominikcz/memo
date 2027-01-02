/** Passing content out of the app: the share sheet, the clipboard and the Downloads folder. */
import { FileSharer } from '@capgo/capacitor-file-sharer';
import { Printer } from '@capgo/capacitor-printer';
import { App } from '@capacitor/app';
import { Directory, Filesystem } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
import { webTransfer } from '../transfer.ts';
import type { Progressed, SharedContent, ShareOutcome, Transfer } from '../types.ts';
import { writeOutgoing } from './files.ts';

/** Writes the files where other apps can read them; each is an equal part of the progress. */
async function prepare(files: readonly File[], onprogress?: Progressed) {
	const uris: string[] = [];
	for (const [index, file] of files.entries()) {
		uris.push(await writeOutgoing(file, (done) => onprogress?.((index + done) / files.length)));
	}
	return uris;
}

async function share(
	{ title, text, files }: SharedContent,
	onprogress?: Progressed
): Promise<ShareOutcome> {
	const uris = await prepare(files, onprogress);
	onprogress?.(1);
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

/** The same room as in a browser, see `app.css`. */
const PAGE =
	'<!doctype html><meta charset="utf-8"><style>@page{size:A4;margin:0}body{margin:0}svg{display:block;width:10cm;height:auto;max-height:13.5cm;margin:1cm auto}</style>';

/** Runs `open` and waits until another screen covers the app, or ten seconds at most. */
async function untilCovered(open: () => Promise<void>) {
	let done = () => {};
	const covered = new Promise<void>((resolve) => (done = resolve));
	const listener = await App.addListener('pause', () => done());
	const timer = setTimeout(done, 10_000);
	try {
		await open();
		await covered;
	} finally {
		clearTimeout(timer);
		await listener.remove();
	}
}

/** The names of the files in Downloads that the app can see, such as its own; `null` if none. */
async function downloads(): Promise<string[] | null> {
	try {
		const directory = Directory.ExternalStorage;
		const { files } = await Filesystem.readdir({ directory, path: 'Download' });
		return files.map(({ name }) => name);
	} catch {
		return null;
	}
}

export const nativeTransfer: Transfer = {
	share,
	// Measured on a phone: writing a file takes that many times longer than reading it.
	writingCost: 3.5,
	sharesAnyFile: () => true,
	async copy(content) {
		try {
			await webTransfer.copy(content);
		} catch (error) {
			if (!copyByCommand(content)) throw error;
		}
	},
	// A web view ignores `window.print`, and the share sheet offers printing only to some apps.
	// The plugin answers before the print dialog is there, hence the waiting.
	print: ({ name, svg }) => untilCovered(() => Printer.printHtml({ name, html: PAGE + svg })),
	async save(files, onprogress) {
		const names: string[] = [];
		for (const [index, file] of files.entries()) {
			const path = await writeOutgoing(file, (done) => onprogress?.((index + done) / files.length));
			const saveFile = () =>
				FileSharer.save({
					filename: file.name,
					path,
					// By a more exact one, Android would put pictures and recordings in other folders.
					contentType: 'application/octet-stream',
					android: { saveDirectory: 'downloads' }
				});
			const before = await downloads();
			try {
				await saveFile();
			} catch (error) {
				// Android 9 and older want to be asked first; newer ones answer without a question.
				const { publicStorage } = await Filesystem.requestPermissions();
				if (publicStorage !== 'granted') throw error;
				await saveFile();
			}
			// Android adds a number to a name that is taken, and the plugin does not tell.
			const added = before && (await downloads())?.filter((name) => !before.includes(name));
			names.push(added?.length === 1 ? added[0] : file.name);
		}
		return names;
	}
};
