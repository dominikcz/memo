import { unzipSync } from 'fflate';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { emptyDraft, type Note } from '../domain/note.ts';
import { packBackup, packExport } from './outgoing.ts';

const note = (title: string, body = ''): Note => ({
	...emptyDraft(),
	id: title,
	title,
	body,
	createdAt: 0,
	updatedAt: 0,
	archived: false,
	deletedAt: null
});

const media = {
	size: (id: string) => Promise.resolve(id === 'b' ? 3 : 1),
	read: (id: string) =>
		id === 'gone'
			? Promise.reject(new Error('gone'))
			: Promise.resolve(new File(['RIFF'], `${id}.wav`, { type: 'audio/wav' }))
};

const entries = async (file: File) =>
	Object.keys(unzipSync(new Uint8Array(await file.arrayBuffer()))).sort();

describe('Outgoing files', () => {
	afterEach(() => {
		vi.useRealTimers();
		vi.unstubAllEnvs();
		vi.restoreAllMocks();
	});

	it('names a backup after the local day, also right after midnight', async () => {
		vi.stubEnv('TZ', 'Europe/Warsaw');
		vi.useFakeTimers({ now: new Date('2027-01-15T23:30:00Z') });

		const { file } = await packBackup([note('a')], media, [], '{}');

		expect(file.name).toBe('memo-backup-2027-01-16.zip');
		expect(await entries(file)).toEqual(['a.md', 'memo-settings.json']);
	});

	it('tells what it is busy with, and how far it is', async () => {
		const reports: [string, number | undefined][] = [];
		const body = '[a](memo://attachments/a)\n\n[b](memo://attachments/b)';

		await packBackup([note('n', body)], media, [], '{}', (...report) =>
			reports.push(report as [string, number | undefined])
		);

		expect(reports).toEqual([['reading', 0], ['reading', 0.25], ['reading', 1], ['packing']]);
	});

	it('packs what can be read and names the attachments that cannot', async () => {
		vi.spyOn(console, 'error').mockImplementation(() => {});
		const body = '[voice](memo://attachments/voice)\n\n[lost](memo://attachments/gone)';

		const { file, missing } = await packExport([note('Trip', body)], media, []);

		expect(file.name).toBe('Trip.zip');
		expect(await entries(file)).toEqual(['Trip.md', 'media/voice.wav']);
		expect(missing).toEqual(['lost']);
	});
});
