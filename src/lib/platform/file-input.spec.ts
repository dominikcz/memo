import { describe, expect, it } from 'vitest';
import { withTypeOf } from './file-input.ts';

describe('Chosen files', () => {
	it.each([
		['Recording.weba', 'application/octet-stream', 'audio/webm'],
		['Recording.weba', 'video/webm', 'audio/webm'],
		['song.OGG', 'application/ogg', 'audio/ogg'],
		['song.flac', '', 'audio/flac'],
		['song.mp3', 'audio/mpeg', 'audio/mpeg'],
		['odd.webm', 'audio/webm', 'audio/webm'],
		['archive.zip', 'application/octet-stream', 'application/octet-stream']
	])('takes %s of the type “%s” for %s', async (name, type, expected) => {
		const file = withTypeOf('audio', new File(['sound'], name, { type, lastModified: 5 }));

		expect(file.type).toBe(expected);
		expect(file.name).toBe(name);
		expect(file.lastModified).toBe(5);
		expect(await file.text()).toBe('sound');
	});
});
