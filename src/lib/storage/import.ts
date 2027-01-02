/**
 * Importing files as notes. Reading comes first and stores nothing, so that the user can be
 * asked about the files whose kind is not certain.
 */
import { unzipSync } from 'fflate';
import { isMediaType, mimeFromName } from '../domain/files.ts';
import { copyTitle, normalizeDraft, type Note, type NoteType } from '../domain/note.ts';
import { findColor, findColorByValue, type PaletteColor } from '../domain/palette.ts';
import { copyWords } from '../i18n.ts';
import { attachmentUrl } from '../markdown/attachments.ts';
import { SETTINGS_FILE } from '../markdown/export.ts';
import {
	importedBody,
	looksLikeTodo,
	parseDocument,
	relativeLinks,
	replaceLinks,
	type ImportedDocument,
	type ImportedMeta
} from '../markdown/import.ts';
import { serializeTodo } from '../markdown/todo.ts';
import { m } from '../paraglide/messages.js';
import type {
	AttachmentRecord,
	AttachmentStore,
	NoteStore,
	Progressed
} from '../platform/types.ts';
import { repaired } from './recordings.ts';

export interface ImportFile {
	name: string;
	type: string;
	data: Uint8Array<ArrayBuffer>;
}

export interface PlannedNote extends ImportedDocument {
	/** The path of the file, which also tells the user what is asked about. */
	source: string;
	/** `null` when the user has to choose. */
	type: NoteType | null;
	/** Plain text rather than Markdown. */
	plain: boolean;
	/** Addresses in the body that point at imported media, with their paths. */
	media: Map<string, string>;
}

export interface MediaFile {
	name: string;
	mimeType: string;
	data: Uint8Array<ArrayBuffer>;
}

export interface ImportPlan {
	notes: PlannedNote[];
	media: Map<string, MediaFile>;
	/** Files that could not be imported, with the reason. */
	problems: string[];
	/** The settings, when the files include a backup of them. */
	settings: Record<string, unknown> | null;
}

export interface ImportOutcome {
	added: number;
	/** Already here in the same version. */
	skipped: number;
	/** Taken back out of the trash. */
	restored: number;
	/** The palette with the colors the files brought; the caller keeps it. */
	palette: PaletteColor[];
}

const baseName = (path: string) => path.slice(path.lastIndexOf('/') + 1);
const folder = (path: string) => path.slice(0, path.lastIndexOf('/') + 1);
const stem = (path: string) => baseName(path).replace(/\.[^.]*$/, '');

/** `null` for data that is not text. */
function decodeText(data: Uint8Array): string | null {
	const encoding =
		data[0] === 0xff && data[1] === 0xfe
			? 'utf-16le'
			: data[0] === 0xfe && data[1] === 0xff
				? 'utf-16be'
				: 'utf-8';
	let text: string;
	try {
		text = new TextDecoder(encoding, { fatal: true }).decode(data);
	} catch {
		return null;
	}
	return text.includes('\0') ? null : text;
}

/** The files inside ZIP archives, in place of the archives. */
function unpack(files: readonly ImportFile[], problems: string[]): ImportFile[] {
	return files.flatMap((file): ImportFile[] => {
		if (!/\.zip$/i.test(file.name)) return [file];
		try {
			return Object.entries(unzipSync(file.data))
				.filter(([path]) => !path.endsWith('/') && !/(^|\/)(__MACOSX\/|\.)/.test(path))
				.map(([path, data]) => ({ name: `${file.name}/${path}`, type: '', data }));
		} catch (error) {
			console.error('Failed to unpack an archive', error);
			problems.push(`${file.name} (${m['import.damaged_archive']()})`);
			return [];
		}
	});
}

/** The media file a relative address of a document at `from` points at. */
function findMedia(media: ReadonlyMap<string, MediaFile>, from: string, url: string) {
	let target = url.replace(/[?#].*$/, '');
	try {
		target = decodeURIComponent(target);
	} catch {
		// A stray `%` is part of the name.
	}
	target = target.replace(/^(?:\.?\/)+/, '');
	if (media.has(folder(from) + target)) return folder(from) + target;
	if (media.has(target)) return target;
	const name = baseName(target);
	return [...media.keys()].find((path) => baseName(path) === name);
}

/** `null` for a settings file that cannot be used. */
function parseSettingsFile(data: Uint8Array): Record<string, unknown> | null {
	try {
		const value: unknown = JSON.parse(decodeText(data) ?? '');
		return value && typeof value === 'object' && !Array.isArray(value)
			? (value as Record<string, unknown>)
			: null;
	} catch {
		return null;
	}
}

export function readImport(files: readonly ImportFile[]): ImportPlan {
	const problems: string[] = [];
	const media = new Map<string, MediaFile>();
	const texts: { path: string; text: string; markdown: boolean }[] = [];
	let settings: ImportPlan['settings'] = null;

	for (const { name, type, data } of unpack(files, problems)) {
		if (baseName(name) === SETTINGS_FILE) {
			settings = parseSettingsFile(data);
			if (!settings) problems.push(`${name} (${m['import.damaged_settings']()})`);
			continue;
		}
		const known = mimeFromName(name);
		const markdown = /\.(md|markdown)$/i.test(name);
		const text = isMediaType(known) ? null : decodeText(data);
		if (text !== null) texts.push({ path: name, text, markdown });
		else if (isMediaType(known || type)) {
			media.set(name, { name: baseName(name), mimeType: known || type, data });
		} else {
			problems.push(`${name} (${m['import.unknown_file']()})`);
		}
	}

	const notes = texts.map(({ path, text, markdown }): PlannedNote => {
		const document = parseDocument(text);
		const links = new Map<string, string>();
		for (const url of relativeLinks(document.body)) {
			const target = findMedia(media, path, url);
			if (target) links.set(url, target);
		}
		const { meta } = document;
		// An exported note keeps its empty title; other files are named after themselves.
		const title = document.title || (meta.id ? '' : stem(path));
		const type = meta.type ?? (looksLikeTodo(document.title, document.body) ? 'todo' : null);
		return { ...document, title, source: path, type, plain: !markdown, media: links };
	});
	return { notes, media, problems, settings };
}

/** The palette entry for the color of an imported note, adding it when it is a new one. */
function colorFor(palette: PaletteColor[], color: ImportedMeta['color']): string | null {
	if (!color) return null;
	// Without a shade, as in a file written by hand, only the id of a color like “red” will do.
	const known = color.value
		? findColorByValue(palette, color.value)
		: findColor(palette, color.name);
	if (known) return known.id;
	if (!color.value) return null;
	const added = { id: crypto.randomUUID(), value: color.value.toLowerCase() };
	palette.push(added);
	return added.id;
}

/**
 * Stores what was read. `types` answers for the notes of unknown kind, in the order of the
 * plan. All of the notes are stored or none, and then no attachment is left behind. The
 * progress is that of writing the attachments, by their sizes, and 1 once the notes are next.
 */
export async function applyImport(
	plan: ImportPlan,
	types: readonly NoteType[],
	notes: NoteStore,
	attachments: AttachmentStore,
	colors: readonly PaletteColor[],
	onprogress?: Progressed
): Promise<ImportOutcome> {
	const existing = (await notes.list()).notes;
	const byId = new Map(existing.map((note) => [note.id, note]));
	const titles = new Set(existing.map((note) => note.title));
	const palette = colors.map((color) => ({ ...color }));
	const now = Date.now();
	const records: Note[] = [];
	const restored: string[] = [];
	const stored: AttachmentRecord[] = [];
	const urls = new Map<string, string>();
	let skipped = 0;
	let undecided = 0;

	const isHere = ({ meta }: PlannedNote) =>
		!!meta.id && byId.get(meta.id)?.updatedAt === meta.updatedAt;
	const mediaOf = (planned: readonly PlannedNote[]) =>
		new Set(planned.flatMap((note) => [...note.media.values()]));
	const wanted = mediaOf(plan.notes.filter((note) => !isHere(note)));
	const unwanted = mediaOf(plan.notes.filter(isHere));
	let total = 0;
	for (const [path, { data }] of plan.media) {
		if (wanted.has(path) || !unwanted.has(path)) total += data.length;
	}
	let written = 0;

	const attach = async (path: string, mimeType?: string) => {
		let url = urls.get(path);
		if (url) return url;
		const file = plan.media.get(path)!;
		const type = mimeType ?? file.mimeType;
		const blob = new Blob([file.data], { type });
		const record: AttachmentRecord = {
			id: crypto.randomUUID(),
			name: file.name,
			mimeType: type,
			size: file.data.length,
			createdAt: now,
			source: 'copy',
			blob: (await repaired(blob)) ?? blob
		};
		const report = (done: number) =>
			total && onprogress?.(Math.min(1, (written + done * record.size) / total));
		await attachments.put(record, report);
		stored.push(record);
		report(1);
		written += record.size;
		url = attachmentUrl(record.id);
		urls.set(path, url);
		return url;
	};

	/** Newer entries first, in the order of the files. */
	const stamp = () => now - records.length;

	try {
		for (const planned of plan.notes) {
			const { meta } = planned;
			const type = planned.type ?? types[undecided++] ?? 'note';
			let { title } = planned;
			let id = meta.id;
			const same = id ? byId.get(id) : undefined;
			if (same) {
				if (same.updatedAt === meta.updatedAt) {
					if (same.deletedAt === null) skipped++;
					else restored.push(same.id);
					continue;
				}
				// A different version is kept next to the one that is here.
				id = null;
				title = copyTitle(title, titles, copyWords());
			}
			const links = new Map<string, string>();
			for (const [url, path] of planned.media) {
				links.set(url, await attach(path, meta.types[url]));
			}
			const createdAt = meta.createdAt ?? stamp();
			const note: Note = {
				...normalizeDraft({
					type,
					title,
					body: importedBody(replaceLinks(planned.body, links), type, planned.plain),
					labels: meta.labels,
					color: colorFor(palette, meta.color),
					important: meta.important,
					remindAt: meta.remindAt
				}),
				id: id ?? crypto.randomUUID(),
				createdAt,
				updatedAt: meta.updatedAt ?? createdAt,
				archived: meta.archived,
				deletedAt: null
			};
			byId.set(note.id, note);
			titles.add(note.title);
			records.push(note);
		}

		const used = new Set(plan.notes.flatMap((note) => [...note.media.values()]));
		for (const [path, file] of plan.media) {
			// Media no document refers to make notes of their own.
			if (used.has(path)) continue;
			const image = file.mimeType.startsWith('image/');
			const name = image ? stem(path) : file.name;
			const body = serializeTodo({ items: [], media: [{ url: await attach(path), name, image }] });
			records.push({
				id: crypto.randomUUID(),
				type: 'note',
				title: stem(path),
				body,
				labels: [],
				color: null,
				important: false,
				remindAt: null,
				createdAt: stamp(),
				updatedAt: stamp(),
				archived: false,
				deletedAt: null
			});
		}

		onprogress?.(1);
		// Restoring first: when saving fails, nothing refers to the attachments yet.
		await notes.update(restored, (note) => ({ ...note, deletedAt: null }));
		await notes.saveAll(records);
	} catch (error) {
		for (const { id } of stored) await attachments.delete(id);
		throw error;
	}
	return { added: records.length, skipped, restored: restored.length, palette };
}
