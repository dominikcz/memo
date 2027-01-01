import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { AttachmentRecord, AttachmentStore } from '../platform/types.ts';
import { repaired } from './recordings.ts';
import { saveAttachment } from './save-attachment.ts';

/** Recorded with Firefox: a red picture, green from 1.5 s on, with silence. */
const RECORDING = readFileSync('e2e/fixtures/firefox.webm');

const bytes = async (blob: Blob) => new Uint8Array(await blob.arrayBuffer());

/** How many bytes differ, and whether only in the bit that marks a piece of sound. */
function compare(before: Uint8Array, after: Uint8Array) {
	const changed = [...before.keys()].filter((at) => before[at] !== after[at]);
	return { changed: changed.length, marks: changed.every((at) => after[at] === before[at] + 0x80) };
}

describe('Recordings of Firefox', () => {
	const recording = new Blob([RECORDING], { type: 'video/webm' });

	it('get their sound marked and are the same otherwise', async () => {
		const result = (await repaired(recording))!;

		expect(result.type).toBe('video/webm');
		expect(result.size).toBe(recording.size);
		const { changed, marks } = compare(RECORDING, await bytes(result));
		expect(changed).toBeGreaterThan(100);
		expect(marks).toBe(true);
		expect(await repaired(result)).toBeNull();
	});

	it('are repaired also when they are larger than what is looked at first', async () => {
		// An element with nothing in it, of 2 MB, between the header and the recording itself.
		const filler = new Uint8Array(2_000_000 + 5);
		filler.set([0xec, 0x10, ...[16, 8, 0].map((shift) => (2_000_000 >> shift) & 0xff)]);
		const segment = RECORDING.indexOf(Buffer.from([0x18, 0x53, 0x80, 0x67]));
		const parts = [RECORDING.subarray(0, segment), filler, RECORDING.subarray(segment)];
		const large = new Blob(parts);

		const result = (await repaired(large))!;
		expect(compare(await bytes(large), await bytes(result)).changed).toBeGreaterThan(100);
	});

	it.each([
		['another format', new Blob(['RIFF....WAVE'])],
		['an empty file', new Blob([])],
		['a header alone', new Blob([RECORDING.subarray(0, 60)])]
	])('are not mistaken for %s', async (_, blob) => {
		expect(await repaired(blob)).toBeNull();
	});

	it('are repaired when attached, and a linked one becomes a copy', async () => {
		const stored: AttachmentRecord[] = [];
		const store = {
			put: (record: AttachmentRecord) => Promise.resolve(void stored.push(record))
		} as AttachmentStore;
		const handle = {} as FileSystemFileHandle;
		await saveAttachment({ file: new File([recording], 'clip.webm'), handle }, store);
		await saveAttachment({ file: new File(['RIFF'], 'voice.wav'), handle }, store);

		const [clip, voice] = stored;
		expect(clip.source === 'copy' && (await repaired(clip.blob))).toBeNull();
		expect(voice.source).toBe('handle');
	});
});
