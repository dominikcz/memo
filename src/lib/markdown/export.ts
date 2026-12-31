/** Notes as portable Markdown, for sharing and export. */
import { stringifyMarkdown } from './mdast.ts';
import { mimeFromName } from '../domain/files.ts';
import type { Note } from '../domain/note.ts';
import { findColor, type PaletteColor } from '../domain/palette.ts';
import { DONE_MARKER } from '../domain/reminder.ts';
import { attachmentRefs, attachmentUrl } from './attachments.ts';

/** The file of a backup that holds the settings. */
export const SETTINGS_FILE = 'memo-settings.json';

export interface ExportedFile {
	name: string;
	data: Uint8Array;
}

export interface ExportedAttachment {
	name: string;
	data: Uint8Array;
	type?: string;
}

// Characters that file systems refuse, plus control characters.
// eslint-disable-next-line no-control-regex
const FORBIDDEN = /[\\/:*?"<>|\u0000-\u001f]+/g;

/** A name usable on any system, unique among `taken` (which it joins). */
export function fileName(title: string, extension: string, taken: Set<string>): string {
	const base =
		title
			.replace(FORBIDDEN, '-')
			.replace(/^[\s.-]+|[\s.]+$/g, '')
			.slice(0, 80) || 'note';
	let name = `${base}${extension}`;
	for (let n = 2; taken.has(name.toLowerCase()); n++) name = `${base} (${n})${extension}`;
	taken.add(name.toLowerCase());
	return name;
}

/** Splits `photo.tar.png` into `photo.tar` and `.png`. */
function splitName(name: string): [string, string] {
	const dot = name.lastIndexOf('.');
	return dot > 0 ? [name.slice(0, dot), name.slice(dot)] : [name, ''];
}

const heading = (text: string) =>
	stringifyMarkdown({
		type: 'root',
		children: [{ type: 'heading', depth: 1, children: [{ type: 'text', value: text }] }]
	});

/** Attachment addresses work only inside the app, so they are replaced by `links`. */
function relink(body: string, links: ReadonlyMap<string, string>): string {
	return attachmentRefs(body).reduce((text, { id }) => {
		const link = links.get(id);
		return link === undefined ? text : text.replaceAll(attachmentUrl(id), link);
	}, body);
}

/** Text to send to someone: the star stays visible in the title, completion times do not. */
export function shareMarkdown(note: Note, links: ReadonlyMap<string, string>): string {
	const title = [note.important ? '★' : '', note.title].filter(Boolean).join(' ');
	const body = relink(note.body, links).replace(new RegExp(` ?${DONE_MARKER.source}`, 'g'), '');
	return [title && heading(title), body].filter(Boolean).join('\n\n');
}

/** A front matter value: plain where YAML reads it back as the same text, quoted otherwise. */
const scalar = (value: string) => (/^[A-Za-z][\w-]*$/.test(value) ? value : JSON.stringify(value));

/**
 * Text to keep: what Markdown cannot express goes to the front matter, together with what the
 * import needs to restore the note as it was.
 */
export function exportMarkdown(
	note: Note,
	links: ReadonlyMap<string, string>,
	palette: readonly PaletteColor[],
	/** Media types the file names do not tell, by exported address. */
	types: ReadonlyMap<string, string> = new Map()
): string {
	const color = findColor(palette, note.color);
	const media = attachmentRefs(note.body).flatMap(({ id }) => {
		const link = links.get(id);
		const type = link && types.get(link);
		return type ? [[link, type]] : [];
	});
	const meta = [
		note.labels.length && `labels: ${JSON.stringify(note.labels)}`,
		note.color && `color: ${scalar(color?.value ?? note.color)}`,
		note.important && 'important: true',
		note.remindAt && `remind: ${JSON.stringify(note.remindAt)}`,
		`type: ${note.type}`,
		`id: ${scalar(note.id)}`,
		`created: ${new Date(note.createdAt).toISOString()}`,
		`updated: ${new Date(note.updatedAt).toISOString()}`,
		note.archived && 'archived: true',
		media.length && `media: ${JSON.stringify(Object.fromEntries(media))}`
	].filter(Boolean);
	const front = ['---', ...meta, '---'].join('\n');
	const parts = [front, note.title && heading(note.title), relink(note.body, links)];
	return parts.filter(Boolean).join('\n\n') + '\n';
}

/**
 * One `.md` file per note and the attachments in `media/`. Links to attachments point at those
 * files; a missing attachment keeps its address.
 */
export function exportFiles(
	notes: readonly Note[],
	attachments: ReadonlyMap<string, ExportedAttachment>,
	palette: readonly PaletteColor[]
): ExportedFile[] {
	const files: ExportedFile[] = [];
	const links = new Map<string, string>();
	const types = new Map<string, string>();
	const takenMedia = new Set<string>();
	for (const [id, { name, data, type }] of attachments) {
		const [base, extension] = splitName(name);
		const file = fileName(base, extension.replace(FORBIDDEN, ''), takenMedia);
		const link = `media/${encodeURI(file).replace(/\(/g, '%28').replace(/\)/g, '%29')}`;
		links.set(id, link);
		if (type && type !== mimeFromName(file)) types.set(link, type);
		files.push({ name: `media/${file}`, data });
	}
	const takenNotes = new Set<string>();
	const encoder = new TextEncoder();
	const documents = notes.map((note) => ({
		name: fileName(note.title, '.md', takenNotes),
		data: encoder.encode(exportMarkdown(note, links, palette, types))
	}));
	return [...documents, ...files];
}
