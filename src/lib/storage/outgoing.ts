/** Puts notes and their attachments together for sharing, export and backup. */
import { strToU8, zipSync, type Zippable } from 'fflate';
import { isoDay } from '../domain/date-format.ts';
import type { Note } from '../domain/note.ts';
import type { PaletteColor } from '../domain/palette.ts';
import { attachmentRefs } from '../markdown/attachments.ts';
import {
	exportFiles,
	fileName,
	SETTINGS_FILE,
	shareMarkdown,
	type ExportedAttachment,
	type ExportedFile
} from '../markdown/export.ts';
import { m } from '../paraglide/messages.js';
import type { MediaResolver, SharedContent } from '../platform/types.ts';
import { encryptBackup } from './encryption.ts';

type Media = Pick<MediaResolver, 'read'>;

export interface Packed {
	file: File;
	/** Names of the attachments that could not be read. */
	missing: string[];
}

/** The contents of every attachment of the notes. */
async function loadAttachments(notes: readonly Note[], media: Media) {
	const attachments = new Map<string, Required<ExportedAttachment>>();
	const missing: string[] = [];
	for (const ref of notes.flatMap((note) => attachmentRefs(note.body))) {
		if (attachments.has(ref.id)) continue;
		try {
			const file = await media.read(ref.id);
			attachments.set(ref.id, {
				name: file.name,
				type: file.type,
				data: new Uint8Array(await file.arrayBuffer())
			});
		} catch (error) {
			console.error('Failed to read an attachment', error);
			missing.push(ref.name || ref.id);
		}
	}
	return { attachments, missing };
}

const fileOf = (name: string, data: Uint8Array, type: string) =>
	new File([data as Uint8Array<ArrayBuffer>], name, { type });

function zip(files: readonly ExportedFile[], name: string): File {
	const tree: Zippable = {};
	// Recordings and pictures are compressed already.
	for (const file of files)
		tree[file.name] = [file.data, { level: /\.(md|json)$/.test(file.name) ? 6 : 0 }];
	return fileOf(name, zipSync(tree), 'application/zip');
}

/** One `.md` file for a single note without attachments, otherwise a `.zip`. */
export async function packExport(
	notes: readonly Note[],
	media: Media,
	palette: readonly PaletteColor[]
): Promise<Packed> {
	const { attachments, missing } = await loadAttachments(notes, media);
	const files = exportFiles(notes, attachments, palette);
	if (files.length === 1) {
		const [{ name, data }] = files;
		return { file: fileOf(name, data, 'text/markdown;charset=utf-8'), missing };
	}
	const name =
		notes.length === 1
			? fileName(notes[0].title, '.zip', new Set())
			: `memo-export-${isoDay(new Date())}.zip`;
	return { file: zip(files, name), missing };
}

/** All of the notes with their attachments, and the settings, in one `.zip`. */
export async function packBackup(
	notes: readonly Note[],
	media: Media,
	palette: readonly PaletteColor[],
	settingsJson: string
): Promise<Packed> {
	const { attachments, missing } = await loadAttachments(notes, media);
	const files = [
		...exportFiles(notes, attachments, palette),
		{ name: SETTINGS_FILE, data: strToU8(settingsJson) }
	];
	return { file: zip(files, `memo-backup-${isoDay(new Date())}.zip`), missing };
}

/** The backup locked with a key card; only Memo opens it, hence the extension. */
export async function lockBackup(backup: File, code: string): Promise<File> {
	const parts = await encryptBackup(new Uint8Array(await backup.arrayBuffer()), code);
	const name = backup.name.replace(/\.zip$/, '.memo');
	return new File(parts, name, { type: 'application/octet-stream' });
}

/** The text of the notes as Markdown, and their attachments as files to send along. */
export async function shareContent(
	notes: readonly Note[],
	media: Media
): Promise<SharedContent & { missing: string[] }> {
	const { attachments, missing } = await loadAttachments(notes, media);
	const taken = new Set<string>();
	const links = new Map<string, string>();
	const files: File[] = [];
	for (const [id, { name, type, data }] of attachments) {
		const dot = name.lastIndexOf('.');
		const unique =
			dot > 0 ? fileName(name.slice(0, dot), name.slice(dot), taken) : fileName(name, '', taken);
		links.set(id, encodeURI(unique));
		files.push(fileOf(unique, data, type));
	}
	return {
		title: notes.length === 1 ? notes[0].title : m['notes.count']({ count: notes.length }),
		text: notes.map((note) => shareMarkdown(note, links)).join('\n\n---\n\n'),
		files,
		missing
	};
}
