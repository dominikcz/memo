import { DatabaseSync, type SQLInputValue } from 'node:sqlite';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { emptyDraft, InvalidNoteError, type Note } from '../../domain/note.ts';
import type { AttachmentRecord, Reminder } from '../types.ts';

interface Planned {
	id: number;
	title: string;
	extra: { noteId?: string; at?: number };
}

type Listener = (event: object) => void;

/** What the plugins keep on the device. */
interface Device {
	sql: unknown;
	files: Map<string, string[]>;
	downloads: string[];
	planned: unknown[];
	display: string;
	microphone: string;
	listeners: Record<string, Listener>;
	started: number;
	scheduled: number;
}

const device = vi.hoisted((): Device => ({
	sql: undefined,
	files: new Map(),
	downloads: [],
	planned: [],
	display: 'granted',
	microphone: 'granted',
	listeners: {},
	started: 0,
	scheduled: 0
}));

vi.mock('@capacitor-community/sqlite', () => ({
	CapacitorSQLite: {},
	SQLiteConnection: class {
		checkConnectionsConsistency = () => Promise.resolve({ result: true });
		createConnection() {
			const sql = new DatabaseSync(':memory:');
			device.sql = sql;
			const run = (statement: string, values: SQLInputValue[]) =>
				sql.prepare(statement).run(...values);
			return Promise.resolve({
				open: () => Promise.resolve(),
				execute: (statements: string) => Promise.resolve(sql.exec(statements)),
				query: (statement: string, values: SQLInputValue[]) =>
					Promise.resolve({ values: sql.prepare(statement).all(...values) }),
				async executeSet(set: { statement: string; values: SQLInputValue[] }[]) {
					await Promise.resolve();
					sql.exec('BEGIN');
					try {
						for (const { statement, values } of set) run(statement, values);
						sql.exec('COMMIT');
					} catch (error) {
						sql.exec('ROLLBACK');
						throw error;
					}
				}
			});
		}
	}
}));

vi.mock('@capacitor/filesystem', () => ({
	Directory: { Data: 'DATA', Cache: 'CACHE', ExternalStorage: 'EXTERNAL_STORAGE' },
	Filesystem: {
		writeFile({ path, data }: { path: string; data: string }) {
			device.files.set(path, [data]);
			return Promise.resolve({ uri: `file:///${path}` });
		},
		appendFile({ path, data }: { path: string; data: string }) {
			device.files.get(path)!.push(data);
			return Promise.resolve();
		},
		deleteFile({ path }: { path: string }) {
			device.files.delete(path);
			return Promise.resolve();
		},
		readdir: ({ directory }: { directory?: string } = {}) =>
			Promise.resolve({
				files:
					directory === 'EXTERNAL_STORAGE'
						? device.downloads.map((name) => ({ name }))
						: [...device.files.keys()].map((path) => ({ name: path.split('/')[1] }))
			})
	}
}));

vi.mock('@capgo/capacitor-file-sharer', () => ({
	FileSharer: {
		// Like Android, which adds a number to a name that is taken.
		save({ filename }: { filename: string }) {
			const taken = device.downloads.includes(filename);
			device.downloads.push(taken ? filename.replace('.', ' (1).') : filename);
			return Promise.resolve({});
		}
	}
}));

vi.mock('@capgo/capacitor-printer', () => ({ Printer: {} }));
vi.mock('@capacitor/share', () => ({ Share: {} }));
vi.mock('@capacitor/app', () => ({ App: {} }));

vi.mock('@capacitor/local-notifications', () => ({
	LocalNotifications: {
		checkPermissions: () => Promise.resolve({ display: device.display }),
		createChannel: () => Promise.resolve(),
		getPending: () => Promise.resolve({ notifications: [...device.planned] }),
		cancel({ notifications }: { notifications: { id: number }[] }) {
			const ids = notifications.map(({ id }) => id);
			device.planned = device.planned.filter((each) => !ids.includes((each as Planned).id));
			return Promise.resolve();
		},
		schedule({ notifications }: { notifications: unknown[] }) {
			const ids = notifications.map((each) => (each as Planned).id);
			device.planned = device.planned.filter((each) => !ids.includes((each as Planned).id));
			device.planned.push(...notifications);
			device.scheduled += notifications.length;
			return Promise.resolve({ notifications: [] });
		}
	}
}));

vi.mock('@capgo/capacitor-speech-recognition', () => ({
	SpeechRecognition: {
		available: () => Promise.resolve({ available: true }),
		requestPermissions: () => Promise.resolve({ speechRecognition: device.microphone }),
		addListener(name: string, listener: Listener) {
			device.listeners[name] = listener;
			return Promise.resolve({ remove: () => Promise.resolve() });
		},
		start() {
			device.started++;
			device.listeners.listeningState({ state: 'started' });
			return Promise.resolve({});
		},
		stop() {
			device.listeners.listeningState({ state: 'stopped', reason: 'userStop' });
			return Promise.resolve();
		}
	}
}));

vi.stubGlobal('document', { addEventListener: () => {}, visibilityState: 'visible' });
vi.stubGlobal(
	'FileReader',
	class {
		result = '';
		onload = () => {};
		readAsDataURL(blob: Blob) {
			void blob.arrayBuffer().then((data) => {
				this.result = `data:;base64,${Buffer.from(data).toString('base64')}`;
				this.onload();
			});
		}
	}
);

const { nativeAttachments, nativeNoteStore } = await import('./stores.ts');
const { nativeNotifications } = await import('./notifications.ts');
const { nativeSpeech } = await import('./speech.ts');
const { nativeTransfer } = await import('./transfer.ts');

const sql = () => device.sql as DatabaseSync;

const note = (id: string, title = id): Note => ({
	...emptyDraft(),
	id,
	title,
	createdAt: 0,
	updatedAt: 0,
	archived: false,
	deletedAt: null
});

describe('Notes in the storage of the phone', () => {
	const onchange = vi.fn();
	const store = nativeNoteStore(onchange);
	const titles = async () => (await store.list()).notes.map(({ title }) => title);

	beforeEach(async () => {
		await store.list();
		sql().exec('DELETE FROM notes');
		await store.saveAll([note('b'), note('a')]);
		onchange.mockClear();
	});

	it('changes and deletes notes and returns them as they were', async () => {
		const before = await store.update(['a', 'missing', 'b'], (record) =>
			record.id === 'a' ? null : { ...record, title: 'changed' }
		);

		expect(before.map(({ title }) => title)).toEqual(['a', 'b']);
		expect(await titles()).toEqual(['changed']);
	});

	it('writes nothing when one of the changes is not valid, or cannot be stored', async () => {
		const change = store.update(['a', 'b'], (record) =>
			record.id === 'a' ? null : { ...record, title: 1 as unknown as string }
		);
		await expect(change).rejects.toThrow(InvalidNoteError);

		sql().exec(
			"CREATE TRIGGER full BEFORE INSERT ON notes WHEN new.id = 'c' BEGIN SELECT RAISE(ABORT, 'disk full'); END"
		);
		await expect(store.saveAll([note('a', 'changed'), note('c')])).rejects.toThrow('disk full');
		sql().exec('DROP TRIGGER full');

		expect(await titles()).toEqual(['a', 'b']);
		expect(onchange).not.toHaveBeenCalled();
	});

	it('lets nothing in between reading and writing of an update', async () => {
		const [before] = await Promise.all([
			store.update(['a'], (record) => ({ ...record, title: `${record.title}!` })),
			store.save(note('a', 'typed later'))
		]);

		expect(before).toEqual([note('a')]);
		expect(await titles()).toEqual(['typed later', 'b']);
		expect(onchange).toHaveBeenCalledTimes(2);
	});

	it('reports damaged records and returns the others', async () => {
		sql().exec(`INSERT INTO notes VALUES ('c', '{"id":')`);

		const { notes, errors } = await store.list();
		expect(notes).toHaveLength(2);
		expect(errors).toHaveLength(1);
		await expect(store.get('c')).rejects.toThrow();
		expect(await store.get('missing')).toBeNull();
	});
});

describe('Attachments in the files of the phone', () => {
	const attachment = (id: string, content: BlobPart): AttachmentRecord => {
		const blob = new Blob([content]);
		const meta = { id, name: 'Clip.webm', mimeType: 'video/webm', size: blob.size, createdAt: 1 };
		return { ...meta, source: 'copy', blob };
	};
	const contents = () =>
		[...device.files.values()].map((pieces) =>
			Buffer.concat(pieces.map((piece) => Buffer.from(piece, 'base64')))
		);

	beforeEach(async () => {
		for (const id of await nativeAttachments.ids()) await nativeAttachments.delete(id);
		device.files.clear();
	});

	it('writes a large file in pieces, and replaces and deletes it', async () => {
		// Enough for three pieces.
		const large = new Uint8Array(14_000_000).map((_, index) => index % 251);
		const progress: number[] = [];
		await nativeAttachments.put(attachment('a', large), (done) => progress.push(done));
		expect(progress).toEqual([expect.closeTo(0.45), expect.closeTo(0.9), 1]);
		expect(contents()).toEqual([Buffer.from(large)]);
		expect([...device.files.keys()][0]).toMatch(/^attachments\/[\w-]+\.webm$/);

		await nativeAttachments.put(attachment('a', 'new'));
		expect(contents()).toEqual([Buffer.from('new')]);

		await nativeAttachments.delete('a');
		expect(device.files.size).toBe(0);
	});

	it('deletes files left by a crash, but not one that is being written', async () => {
		device.files.set('attachments/left.jpg', ['']);
		const writing = nativeAttachments.put(attachment('a', 'photo'));
		await vi.waitFor(() => expect(device.files.size).toBe(2));
		await nativeAttachments.ids();
		await writing;

		expect(contents()).toEqual([Buffer.from('photo')]);
		expect(await nativeAttachments.ids()).toEqual(['a']);
	});
});

describe('Files saved to Downloads', () => {
	it('are reported by the names they got', async () => {
		const file = new File(['x'], 'backup.memo');

		expect(await nativeTransfer.save([file])).toEqual(['backup.memo']);
		expect(await nativeTransfer.save([file])).toEqual(['backup (1).memo']);
	});
});

describe('Dictation with the service of the phone', () => {
	async function dictate() {
		device.started = 0;
		const log: string[] = [];
		const stop = (await nativeSpeech()).start({
			language: 'pl-PL',
			local: false,
			ontext: (text) => log.push(text),
			oninterim: () => {},
			onphase: () => {},
			onerror: (reason) => log.push(`error ${reason}`),
			onend: () => log.push('end')
		});
		const hear = (text: string) => device.listeners.partialResults({ matches: [text] });
		const finish = () => device.listeners.listeningState({ state: 'stopped' });
		return { log, stop, hear, finish };
	}

	beforeEach(() => {
		device.microphone = 'granted';
	});

	it('listens to phrase after phrase, and ends after a silence', async () => {
		const { log, hear, finish } = await dictate();
		await vi.waitFor(() => expect(device.started).toBe(1));
		hear('milk');
		hear('milk and bread');
		finish();
		expect(log).toEqual(['milk and bread']);
		expect(device.started).toBe(2);

		device.listeners.error({ code: 'NO_MATCH' });
		finish();
		expect(log).toEqual(['milk and bread', 'end']);
		expect(device.started).toBe(2);
	});

	it('keeps the phrase that was being said when stopped', async () => {
		const { log, stop, hear } = await dictate();
		await vi.waitFor(() => expect(device.started).toBe(1));
		hear('eggs');
		stop();
		expect(log).toEqual(['eggs', 'end']);
	});

	it('reports a failure once, and a refused microphone', async () => {
		const { log, finish } = await dictate();
		await vi.waitFor(() => expect(device.started).toBe(1));
		device.listeners.error({ code: 'NETWORK_TIMEOUT' });
		finish();
		expect(log).toEqual(['error network', 'end']);

		const service = await dictate();
		await vi.waitFor(() => expect(device.started).toBe(1));
		device.listeners.error({ code: 'INSUFFICIENT_PERMISSIONS' });
		expect(service.log).toEqual(['error service-blocked', 'end']);

		device.microphone = 'denied';
		const refused = await dictate();
		await vi.waitFor(() => expect(refused.log).toEqual(['error not-allowed', 'end']));
		expect(device.started).toBe(0);
	});
});

describe('Notifications planned ahead', () => {
	const HOUR = 60 * 60 * 1000;
	const reminder = (key: string, hours: number, title = key): Reminder => ({
		key,
		noteId: key,
		at: Date.now() + hours * HOUR,
		title,
		body: ''
	});
	const planned = () => (device.planned as Planned[]).map(({ title }) => title).sort();

	beforeEach(() => {
		device.planned = [];
		device.display = 'granted';
	});

	it('plans what is to come, once, and replaces what has changed', async () => {
		const notifications = await nativeNotifications();
		const [past, same, changed, removed] = [
			reminder('past', -1),
			reminder('same', 1),
			reminder('changed', 2),
			reminder('removed', 3)
		];
		await notifications.announce([past, same, changed, removed]);
		expect(planned()).toEqual(['changed', 'removed', 'same']);

		await notifications.announce([past, same, { ...changed, title: 'new title' }]);
		expect(planned()).toEqual(['new title', 'same']);
	});

	it('plans everything again after a start, in case the alarms were dropped', async () => {
		const due = reminder('a', 1);
		await (await nativeNotifications()).announce([due]);
		device.scheduled = 0;

		const restarted = await nativeNotifications();
		await restarted.announce([due]);
		await restarted.announce([due]);
		expect(device.scheduled).toBe(1);
		expect(planned()).toEqual(['a']);
	});

	it('takes back everything but what was already shown', async () => {
		device.planned = [{ id: 1, title: 'shown', extra: { at: Date.now() - HOUR } }];
		const notifications = await nativeNotifications();
		await notifications.announce([reminder('a', 1)]);
		await notifications.announce([]);
		expect(planned()).toEqual(['shown']);
	});

	it('plans nothing without permission', async () => {
		device.display = 'denied';
		await (await nativeNotifications()).announce([reminder('a', 1)]);
		expect(planned()).toEqual([]);
	});
});
