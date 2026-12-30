/** Sending notes out of the app: the share sheet, or files to download. */
import { zipSync, type Zippable } from 'fflate';
import type { Note } from '../domain/note.ts';
import { attachmentRefs } from '../markdown/attachments.ts';
import {
	exportFiles,
	fileName,
	shareMarkdown,
	type ExportedAttachment
} from '../markdown/export.ts';
import { attachmentStore } from '../storage/attachments.ts';
import type { NoteTransfer, ShareOutcome } from './types.ts';

interface Loaded {
	attachments: Map<string, ExportedAttachment & { type: string }>;
	/** Names of the attachments that could not be read. */
	missing: string[];
}

/** The contents of every attachment of the notes; may ask for access to referenced files. */
async function loadAttachments(notes: readonly Note[]): Promise<Loaded> {
	const attachments: Loaded['attachments'] = new Map();
	const missing: string[] = [];
	for (const ref of notes.flatMap((note) => attachmentRefs(note.body))) {
		if (attachments.has(ref.id)) continue;
		try {
			const record = await attachmentStore.get(ref.id);
			if (!record) throw new Error('not on this device');
			let blob: Blob;
			if (record.source === 'copy') {
				blob = record.blob;
			} else {
				const { handle } = record;
				const access = (await handle.queryPermission?.({ mode: 'read' })) ?? 'granted';
				if (access !== 'granted') await handle.requestPermission?.({ mode: 'read' });
				blob = await handle.getFile();
			}
			attachments.set(ref.id, {
				name: record.name,
				type: record.mimeType,
				data: new Uint8Array(await blob.arrayBuffer())
			});
		} catch (error) {
			console.error('Failed to read an attachment', error);
			missing.push(ref.name || ref.id);
		}
	}
	return { attachments, missing };
}

function download(name: string, data: Uint8Array, type: string) {
	const url = URL.createObjectURL(new Blob([data as Uint8Array<ArrayBuffer>], { type }));
	const link = document.createElement('a');
	link.href = url;
	link.download = name;
	document.body.append(link);
	link.click();
	link.remove();
	// The download starts asynchronously; revoking at once would cancel it in some browsers.
	setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

/** One `.md` file for a single note without attachments, otherwise a `.zip`. */
async function exportNotes(notes: readonly Note[]): Promise<{ missing: string[] }> {
	const { attachments, missing } = await loadAttachments(notes);
	const files = exportFiles(notes, attachments);
	if (files.length === 1) {
		download(files[0].name, files[0].data, 'text/markdown;charset=utf-8');
	} else {
		const tree: Zippable = {};
		// Recordings and pictures are compressed already.
		for (const { name, data } of files)
			tree[name] = [data, { level: name.endsWith('.md') ? 6 : 0 }];
		const date = new Date().toISOString().slice(0, 10);
		const archive =
			notes.length === 1 ? fileName(notes[0].title, '.zip', new Set()) : `memo-export-${date}.zip`;
		download(archive, zipSync(tree), 'application/zip');
	}
	return { missing };
}

/**
 * Opens the share sheet with the notes as Markdown and their attachments as files. Where there
 * is no share sheet the text is copied to the clipboard.
 */
async function shareNotes(notes: readonly Note[]): Promise<ShareOutcome> {
	const { attachments, missing } = await loadAttachments(notes);
	const taken = new Set<string>();
	const links = new Map<string, string>();
	const files: File[] = [];
	for (const [id, { name, type, data }] of attachments) {
		const dot = name.lastIndexOf('.');
		const unique =
			dot > 0 ? fileName(name.slice(0, dot), name.slice(dot), taken) : fileName(name, '', taken);
		links.set(id, encodeURI(unique));
		files.push(new File([data as Uint8Array<ArrayBuffer>], unique, { type }));
	}
	const text = notes.map((note) => shareMarkdown(note, links)).join('\n\n---\n\n');
	if (!navigator.share) {
		await navigator.clipboard.writeText(text);
		return { result: 'copied', missing, unsent: files.length };
	}
	const title = notes.length === 1 ? notes[0].title : `${notes.length} notes`;
	const withFiles = files.length > 0 && !!navigator.canShare?.({ files });
	const unsent = withFiles ? 0 : files.length;
	try {
		await navigator.share({ title, text, files: withFiles ? files : undefined });
	} catch (error) {
		if (error instanceof DOMException && error.name === 'AbortError') {
			return { result: 'cancelled', missing, unsent };
		}
		throw error;
	}
	return { result: 'shared', missing, unsent };
}

export const noteTransfer: NoteTransfer = { share: shareNotes, export: exportNotes };
