import { zipSync } from 'fflate';
import { describe, expect, it } from 'vitest';
import { emptyDraft, type Note } from '../domain/note.ts';
import { DEFAULT_COLORS } from '../domain/palette.ts';
import { exportFiles } from '../markdown/export.ts';
import type { AttachmentRecord, AttachmentStore, NoteStore } from '../platform/types.ts';
import { applyImport, readImport, type ImportFile } from './import.ts';

const bytes = (text: string) => new TextEncoder().encode(text);
const file = (name: string, content: string | Uint8Array, type = ''): ImportFile => ({
	name,
	type,
	data: typeof content === 'string' ? bytes(content) : new Uint8Array(content)
});

function memory(...initial: Note[]) {
	const records = new Map(initial.map((record) => [record.id, record]));
	const files = new Map<string, AttachmentRecord>();
	const notes: NoteStore = {
		list: () => Promise.resolve({ notes: [...records.values()], errors: [] }),
		get: (id) => Promise.resolve(records.get(id) ?? null),
		save: (record) => Promise.resolve(void records.set(record.id, record)),
		delete: (id) => Promise.resolve(void records.delete(id)),
		saveAll: (list) => Promise.resolve(list.forEach((record) => records.set(record.id, record))),
		update(ids, change) {
			const before = ids.flatMap((id) => records.get(id) ?? []);
			for (const record of before) {
				const next = change(record);
				if (next) records.set(record.id, next);
				else records.delete(record.id);
			}
			return Promise.resolve(before);
		}
	};
	const attachments: AttachmentStore = {
		put: (record) => Promise.resolve(void files.set(record.id, record)),
		get: (id) => Promise.resolve(files.get(id) ?? null),
		delete: (id) => Promise.resolve(void files.delete(id)),
		ids: () => Promise.resolve([...files.keys()])
	};
	return { notes, attachments, records, files };
}

const note = (id: string, fields: Partial<Note> = {}): Note => ({
	...emptyDraft(),
	id,
	title: id,
	createdAt: 1000,
	updatedAt: 2000,
	archived: false,
	deletedAt: null,
	...fields
});

const zipOf = (notes: Note[], attachments = new Map(), palette = [...DEFAULT_COLORS]) =>
	file(
		'memo-export.zip',
		zipSync(
			Object.fromEntries(
				exportFiles(notes, attachments, palette).map(({ name, data }) => [name, data])
			)
		)
	);

async function run(files: ImportFile[], store = memory(), types: ('note' | 'todo')[] = []) {
	const plan = readImport(files);
	const outcome = await applyImport(plan, types, store.notes, store.attachments, DEFAULT_COLORS);
	return { plan, outcome, ...store, imported: [...store.records.values()] };
}

describe('Import', () => {
	it('tells how much of the attachments is written, without those of notes that are here', async () => {
		const notes = ['here', 'new', 'large'].map((id) =>
			note(id, { body: `[${id}.mp4](memo://attachments/${id})` })
		);
		const attachments = new Map(
			notes.map(({ id }) => {
				const data = new Uint8Array(id === 'large' ? 30 : 10);
				return [id, { name: `${id}.mp4`, type: 'video/mp4', data }];
			})
		);
		const store = memory(notes[0]);
		store.attachments.put = (record, onprogress) => {
			onprogress?.(0.5);
			return Promise.resolve(void store.files.set(record.id, record));
		};
		const seen: number[] = [];
		const plan = readImport([zipOf(notes, attachments)]);
		await applyImport(plan, [], store.notes, store.attachments, DEFAULT_COLORS, (done) =>
			seen.push(done)
		);

		const sizes = [...store.files.values()].map(({ size }) => size);
		expect([...sizes].sort()).toEqual([10, 30]);
		// Half and all of the first one, half and all of the second, then the notes.
		const first = sizes[0] / 40;
		expect(seen).toEqual([first / 2, first, (1 + first) / 2, 1, 1]);
	});

	it('restores exported notes with their metadata, attachments and custom colors', async () => {
		const sea = { id: 'c1', value: '#006677' };
		const originals = [
			note('plan', {
				title: 'Plan: A',
				body: '![map](memo://attachments/1)\n\n[clip.webm](memo://attachments/2)',
				labels: ['Work', 'a, b'],
				color: 'c1',
				important: true,
				remindAt: '2027-01-15 09:30',
				archived: true
			}),
			note('list', { type: 'todo', title: '', body: '- [ ] ★ Milk\n  - [ ] Oat' })
		];
		const attachments = new Map([
			['1', { name: 'map.png', type: 'image/png', data: new Uint8Array([1, 2]) }],
			['2', { name: 'clip.webm', type: 'audio/webm', data: new Uint8Array([3]) }]
		]);

		const { plan, outcome, imported, files } = await run([
			zipOf(originals, attachments, [...DEFAULT_COLORS, sea])
		]);

		expect(plan.notes.every(({ type }) => type !== null)).toBe(true);
		expect(outcome.added).toBe(2);
		const [plan_, list] = ['plan', 'list'].map((id) => imported.find((n) => n.id === id)!);
		const [image, clip] = [...files.values()];
		expect(image).toMatchObject({ name: 'map.png', mimeType: 'image/png', size: 2 });
		expect(clip).toMatchObject({ name: 'clip.webm', mimeType: 'audio/webm' });
		expect(plan_).toEqual({
			...originals[0],
			color: outcome.palette.at(-1)!.id,
			body: `![map](memo://attachments/${image.id})\n\n[clip.webm](memo://attachments/${clip.id})`
		});
		expect(outcome.palette.at(-1)).toMatchObject({ value: '#006677' });
		expect(list).toEqual(originals[1]);
	});

	it('matches the colors of files from earlier versions by their shade', async () => {
		const old = (id: string, front: string) =>
			file(`${id}.md`, `---\n${front}\nid: ${id}\n---\n\n# ${id}\n`);
		const { outcome, imported } = await run([
			old('a', 'color: Rouge\ncolorValue: "#E5484D"'),
			old('b', 'color: green')
		]);

		expect(outcome.palette).toEqual(DEFAULT_COLORS);
		expect(imported.map((n) => [n.id, n.color]).sort()).toEqual([
			['a', 'red'],
			['b', 'green']
		]);
	});

	it('skips the same version, copies a changed one and restores one from the trash', async () => {
		const here = memory(
			note('same'),
			note('edited', { updatedAt: 9000 }),
			note('binned', { deletedAt: 5 })
		);
		const { outcome, records } = await run(
			[zipOf([note('same'), note('edited'), note('binned')])],
			here
		);

		expect(outcome).toMatchObject({ added: 1, skipped: 1, restored: 1 });
		expect(records.get('binned')!.deletedAt).toBeNull();
		expect([...records.values()].map((n) => n.title)).toEqual([
			'same',
			'edited',
			'binned',
			'edited (copy)'
		]);
	});

	it('asks about text unless it is a heading with task lists', () => {
		const { notes, problems } = readImport([
			file('list.md', '# Shop\n\n- [ ] Milk'),
			file('prose.md', '# Trip\n\nSome text\n\n- [ ] Pack'),
			file('lines.txt', 'Milk\nBread'),
			file('setup.exe', new Uint8Array([0, 1, 2]))
		]);

		expect(notes.map(({ title, type }) => [title, type])).toEqual([
			['Shop', 'todo'],
			['Trip', null],
			['lines', null]
		]);
		expect(problems).toEqual(['setup.exe (not a text, picture, audio or video file)']);
	});

	it('keeps the lines of plain text in either kind of note', async () => {
		const text = file('lines.txt', 'Milk\r\nBread');

		expect((await run([text], memory(), ['note'])).imported[0].body).toBe('Milk\\\nBread');
		expect((await run([text], memory(), ['todo'])).imported[0].body).toBe(
			'- [ ] Milk\n- [ ] Bread'
		);
	});

	it('keeps unknown front matter and reads the tags of other apps', async () => {
		const source = '---\nauthor: Ann\ntags:\n  - home\n---\n\nText';
		const { imported } = await run([file('a.md', source)], memory(), ['note']);

		expect(imported[0]).toMatchObject({ title: 'a', labels: ['home'] });
		expect(imported[0].body).toBe('```yaml\nauthor: Ann\n```\n\nText');
	});

	it('attaches media, linking those a document refers to', async () => {
		const { imported, files } = await run(
			[
				file('doc.md', '# Doc\n\n![a](pics/Photo%201.png)'),
				file('Photo 1.png', new Uint8Array([1]), 'image/png'),
				file('song.mp3', new Uint8Array([2]), 'audio/mpeg')
			],
			memory(),
			['note']
		);

		const [photo, song] = [...files.values()];
		expect(imported.map((n) => [n.title, n.body])).toEqual([
			['Doc', `![a](memo://attachments/${photo.id})`],
			['song', `[song.mp3](memo://attachments/${song.id})`]
		]);
	});

	it('leaves no attachment behind when saving fails', async () => {
		const store = memory();
		store.notes.saveAll = () => Promise.reject(new Error('full'));

		await expect(run([file('a.png', new Uint8Array([1]))], store)).rejects.toThrow('full');
		expect(store.files.size).toBe(0);
	});
});
