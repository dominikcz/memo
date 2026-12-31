/** Sending notes out of the app: the share sheet, or files to download. */
import { strToU8, zipSync, type Zippable } from 'fflate';
import { formatDate } from '../domain/date-format.ts';
import type { Note } from '../domain/note.ts';
import { attachmentRefs } from '../markdown/attachments.ts';
import {
	exportFiles,
	fileName,
	SETTINGS_FILE,
	shareMarkdown,
	type ExportedAttachment,
	type ExportedFile
} from '../markdown/export.ts';
import { shareHtml, shareText } from '../markdown/html.ts';
import { dateStyle, settings } from '../state/settings.svelte.ts';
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

function download(name: string, blob: Blob) {
	const url = URL.createObjectURL(blob);
	const link = document.createElement('a');
	link.href = url;
	link.download = name;
	document.body.append(link);
	link.click();
	link.remove();
	// The download starts asynchronously; revoking at once would cancel it in some browsers.
	setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

const downloadData = (name: string, data: Uint8Array, type: string) =>
	download(name, new Blob([data as Uint8Array<ArrayBuffer>], { type }));

function downloadZip(files: readonly ExportedFile[], name: string) {
	const tree: Zippable = {};
	// Recordings and pictures are compressed already.
	for (const file of files)
		tree[file.name] = [file.data, { level: /\.(md|json)$/.test(file.name) ? 6 : 0 }];
	downloadData(name, zipSync(tree), 'application/zip');
}

const today = () => new Date().toISOString().slice(0, 10);

/** One `.md` file for a single note without attachments, otherwise a `.zip`. */
async function exportNotes(notes: readonly Note[]): Promise<{ missing: string[] }> {
	const { attachments, missing } = await loadAttachments(notes);
	const files = exportFiles(notes, attachments, settings.colors);
	if (files.length === 1) {
		downloadData(files[0].name, files[0].data, 'text/markdown;charset=utf-8');
	} else {
		const archive =
			notes.length === 1
				? fileName(notes[0].title, '.zip', new Set())
				: `memo-export-${today()}.zip`;
		downloadZip(files, archive);
	}
	return { missing };
}

/** All of the notes with their attachments, and the settings, in one `.zip`. */
async function backUpNotes(
	notes: readonly Note[],
	settingsJson: string
): Promise<{ missing: string[] }> {
	const { attachments, missing } = await loadAttachments(notes);
	const files = [
		...exportFiles(notes, attachments, settings.colors),
		{ name: SETTINGS_FILE, data: strToU8(settingsJson) }
	];
	downloadZip(files, `memo-backup-${today()}.zip`);
	return { missing };
}

/** The text of the notes as Markdown, and their attachments as files to send along. */
async function outgoing(notes: readonly Note[]) {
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
	return { text, files, missing };
}

/**
 * Opens the share sheet with the notes as Markdown and their attachments as files. Where there
 * is no share sheet the text is copied to the clipboard.
 */
async function shareNotes(notes: readonly Note[]): Promise<ShareOutcome> {
	const { text, files, missing } = await outgoing(notes);
	if (!navigator.share) {
		await navigator.clipboard.writeText(text);
		return { result: 'copied', missing, unsent: files };
	}
	const title = notes.length === 1 ? notes[0].title : `${notes.length} notes`;
	const withFiles = files.length > 0 && !!navigator.canShare?.({ files });
	const unsent = withFiles ? [] : files;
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

/** A date for someone who reads it later, when “tomorrow” would mean another day. */
function formatDue(due: Date) {
	const style = dateStyle();
	const format = style.format === 'relative' ? 'system' : style.format;
	return formatDate(due, { ...style, format }, { withTime: true });
}

async function copyFormatted(notes: readonly Note[]): Promise<ShareOutcome> {
	const { files, missing } = await outgoing(notes);
	const part = (type: string, content: string) => [type, new Blob([content], { type })] as const;
	// Where formatted text cannot be pasted, tidy plain text is.
	await navigator.clipboard.write([
		new ClipboardItem(
			Object.fromEntries([
				part('text/html', shareHtml(notes, formatDue)),
				part('text/plain', shareText(notes, formatDue))
			])
		)
	]);
	return { result: 'copied', missing, unsent: files };
}

export const noteTransfer: NoteTransfer = {
	share: shareNotes,
	copyFormatted,
	saveFiles: (files) => files.forEach((file) => download(file.name, file)),
	export: exportNotes,
	backUp: backUpNotes
};
