/**
 * Files written with a plugin. It takes text only, so they go to the device in pieces, small enough
 * not to run out of memory with a long recording.
 */
import { Directory, Filesystem } from '@capacitor/filesystem';
import type { Progressed } from '../types.ts';

/**
 * Large pieces cross to the phone much faster than small ones: 14 MB a second against 6 with
 * 768 KB. Divisible by three, so that the Base64 of a piece needs no padding.
 */
const PIECE = 6 * 1024 * 1024;

const base64 = (blob: Blob) =>
	new Promise<string>((resolve, reject) => {
		const reader = new FileReader();
		reader.onload = () => {
			const url = reader.result as string;
			resolve(url.slice(url.indexOf(',') + 1));
		};
		reader.onerror = () => reject(reader.error ?? new Error('unreadable'));
		reader.readAsDataURL(blob);
	});

/** Returns the address of the file. */
export async function writeFile(
	directory: Directory,
	path: string,
	content: Blob,
	onprogress?: Progressed
) {
	const written = (end: number) => onprogress?.(Math.min(1, end / content.size));
	const { uri } = await Filesystem.writeFile({
		directory,
		path,
		data: await base64(content.slice(0, PIECE)),
		recursive: true
	});
	written(PIECE);
	for (let at = PIECE; at < content.size; at += PIECE) {
		const data = await base64(content.slice(at, at + PIECE));
		await Filesystem.appendFile({ directory, path, data });
		written(at + PIECE);
	}
	return uri;
}

/** With the dot; empty when there is none that looks like one. */
export const extension = (name: string) => /\.[a-z0-9]{1,10}$/i.exec(name)?.[0] ?? '';

const OUTGOING = 'outgoing';
const LONGEST_NAME = 100;

function safeName(name: string) {
	// eslint-disable-next-line no-control-regex
	const safe = name.replace(/[\\/:*?"<>|\u0000-\u001f]/g, '_').replace(/^\.+/, '') || 'file';
	const end = extension(safe);
	return safe.length > LONGEST_NAME ? safe.slice(0, LONGEST_NAME - end.length) + end : safe;
}

/** Puts a file where other apps can be given it, in a folder of its own to keep its name. */
export const writeOutgoing = (file: File, onprogress?: Progressed) =>
	writeFile(
		Directory.Cache,
		`${OUTGOING}/${crypto.randomUUID()}/${safeName(file.name)}`,
		file,
		onprogress
	);

/** At start, because nobody tells when another app has finished reading a file. */
export const clearOutgoing = () =>
	Filesystem.rmdir({ directory: Directory.Cache, path: OUTGOING, recursive: true }).catch(() => {
		// There was none.
	});
