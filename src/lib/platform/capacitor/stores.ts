/**
 * Notes and settings in the SQLite database of the app, attachments as files next to it. Unlike
 * the storage of a browser, the system never deletes them to free space.
 */
import { Capacitor } from '@capacitor/core';
import { Directory, Filesystem } from '@capacitor/filesystem';
import { parseNote, type Note } from '../../domain/note.ts';
import { m } from '../../paraglide/messages.js';
import { readNote, readNotes } from '../../storage/records.ts';
import type {
	AttachmentRecord,
	AttachmentStore,
	MediaResolver,
	NoteStore,
	SettingsStore
} from '../types.ts';
import { change, query } from './database.ts';
import { extension, writeFile } from './files.ts';

/** What is no JSON is damaged like any other invalid record, and reported as one. */
function parse(json: string): unknown {
	try {
		return JSON.parse(json);
	} catch {
		return undefined;
	}
}

const saving = (note: Note) => ({
	statement: 'INSERT OR REPLACE INTO notes (id, record) VALUES (?, ?)',
	values: [note.id, JSON.stringify(parseNote(note))]
});
const deleting = (id: string) => ({ statement: 'DELETE FROM notes WHERE id = ?', values: [id] });

/** `undefined` when there is no such note. */
async function readRecord(id: string): Promise<{ record: string } | undefined> {
	const [row] = await query<{ record: string }>('SELECT record FROM notes WHERE id = ?', [id]);
	return row;
}

/** Calls `onchange` after anything was written. */
export function nativeNoteStore(onchange: () => void): NoteStore {
	let queue: Promise<unknown> = Promise.resolve();

	/** `update` reads, changes and writes, and nothing may come in between. */
	function inTurn<T>(work: () => Promise<T>): Promise<T> {
		const result = queue.then(work);
		queue = result.catch(() => undefined);
		return result;
	}

	const write = (save: readonly Note[], remove: readonly string[] = []) =>
		change([...save.map(saving), ...remove.map(deleting)]).then(onchange);

	return {
		list: () =>
			inTurn(async () => {
				const rows = await query<{ record: string }>('SELECT record FROM notes ORDER BY id');
				return readNotes(rows.map(({ record }) => parse(record)));
			}),
		get: (id) =>
			inTurn(async () => {
				const row = await readRecord(id);
				return row ? readNote(parse(row.record)) : null;
			}),
		save: (note) => inTurn(() => write([note])),
		delete: (id) => inTurn(() => write([], [id])),
		saveAll: (notes) => inTurn(() => write(notes)),
		update: (ids, changeNote) =>
			inTurn(async () => {
				const before: Note[] = [];
				const changed: Note[] = [];
				const removed: string[] = [];
				for (const id of ids) {
					const row = await readRecord(id);
					if (!row) continue;
					const note = parseNote(parse(row.record));
					before.push(note);
					const next = changeNote(note);
					if (next) changed.push(next);
					else removed.push(id);
				}
				await write(changed, removed);
				return before;
			})
	};
}

interface StoredFile {
	id: string;
	/** The name of the file in the folder; `name` is the one the user knows. */
	file: string;
	name: string;
	mimeType: string;
	size: number;
	createdAt: number;
}

const FOLDER = 'attachments';
const FIELDS = 'id, file, name, mime_type AS mimeType, size, created_at AS createdAt';

/** Files the database does not know yet, because they are still being written. */
const unfinished = new Set<string>();

async function find(id: string): Promise<StoredFile | undefined> {
	const [row] = await query<StoredFile>(`SELECT ${FIELDS} FROM attachments WHERE id = ?`, [id]);
	return row;
}

const placeOf = (file: string) => ({ directory: Directory.Data, path: `${FOLDER}/${file}` });

/** A file that cannot be deleted only takes space, and is tried again at the next start. */
const discard = (file: string) =>
	Filesystem.deleteFile(placeOf(file)).catch((error: unknown) =>
		console.warn('Cannot delete a file', error)
	);

const urlOf = async ({ file }: StoredFile) =>
	Capacitor.convertFileSrc((await Filesystem.getUri(placeOf(file))).uri);

async function contentOf(stored: StoredFile): Promise<Blob> {
	const response = await fetch(await urlOf(stored));
	if (!response.ok) throw new Error(m['media.unreadable']({ name: stored.name }));
	// On the way the type is guessed from the name; the one it was stored with is known.
	return new Blob([await response.blob()], { type: stored.mimeType });
}

export const nativeAttachments: AttachmentStore = {
	async put(record, onprogress) {
		const content = record.source === 'copy' ? record.blob : await record.handle.getFile();
		const { id, name, mimeType, size, createdAt } = record;
		// The web view tells the type of a file by its extension.
		const file = crypto.randomUUID() + extension(name);
		const previous = await find(id);
		unfinished.add(file);
		try {
			await writeFile(placeOf(file).directory, placeOf(file).path, content, onprogress);
			await change([
				{
					statement:
						'INSERT OR REPLACE INTO attachments (id, file, name, mime_type, size, created_at) VALUES (?, ?, ?, ?, ?, ?)',
					values: [id, file, name, mimeType, size, createdAt]
				}
			]);
		} catch (error) {
			await discard(file);
			throw error;
		} finally {
			unfinished.delete(file);
		}
		if (previous) await discard(previous.file);
	},
	async get(id): Promise<AttachmentRecord | null> {
		const stored = await find(id);
		if (!stored) return null;
		const { name, mimeType, size, createdAt } = stored;
		return { id, name, mimeType, size, createdAt, source: 'copy', blob: await contentOf(stored) };
	},
	async delete(id) {
		const stored = await find(id);
		if (!stored) return;
		await change([{ statement: 'DELETE FROM attachments WHERE id = ?', values: [id] }]);
		await discard(stored.file);
	},
	/** Asked for once, at start, so this is also when files left by a crash are deleted. */
	async ids() {
		const { files } = await Filesystem.readdir({ directory: Directory.Data, path: FOLDER }).catch(
			// Until the first attachment there is no folder.
			() => ({ files: [] })
		);
		const stored = await query<StoredFile>(`SELECT ${FIELDS} FROM attachments`);
		const known = new Set(stored.map(({ file }) => file));
		// Chosen at once: one that is being written may be finished during the deleting.
		const left = files.filter(({ name }) => !known.has(name) && !unfinished.has(name));
		for (const { name } of left) await discard(name);
		return stored.map(({ id }) => id);
	}
};

/** Asks for the picture at the start; without it a web view shows a sign of its own instead. */
const FIRST_FRAME = '#t=0.001';

/** Media are played from the file itself, so a long video does not have to fit in memory. */
export const nativeMedia: MediaResolver = {
	async resolve(id) {
		const stored = await find(id);
		if (!stored) return { status: 'error', message: m['media.missing']() };
		const { name, mimeType } = stored;
		const url = (await urlOf(stored)) + (mimeType.startsWith('video/') ? FIRST_FRAME : '');
		return { status: 'ready', url, mimeType, name };
	},
	async read(id) {
		const stored = await find(id);
		if (!stored) throw new Error('not on this device');
		return new File([await contentOf(stored)], stored.name, { type: stored.mimeType });
	},
	size: async (id) => (await find(id))?.size ?? 0,
	release() {}
};

/** The script in `app.html` reads them from here, before anything of the app is loaded. */
const APPEARANCE_KEY = 'dominikcz/memo:settings';

export const nativeSettings: SettingsStore = {
	async load() {
		const [row] = await query<{ json: string }>('SELECT json FROM settings');
		return row ? (JSON.parse(row.json) as unknown) : null;
	},
	async save(settings) {
		const json = JSON.stringify(settings);
		localStorage.setItem(APPEARANCE_KEY, json);
		await change([
			{ statement: 'INSERT OR REPLACE INTO settings (id, json) VALUES (?, ?)', values: [1, json] }
		]);
	},
	// The app has one window.
	watch() {}
};
