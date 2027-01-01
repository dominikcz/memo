/**
 * Sound in WebM files recorded with Firefox. It does not mark any piece of sound as one that can be
 * played without those before it, though all of them can. Chromium then finds no place to start
 * from: it cannot jump in such a recording, nor play it after having been idle, and gives up.
 */

const EBML = 0x1a45dfa3;
const TRACK = 0xae;
const TRACK_NUMBER = 0xd7;
const TRACK_TYPE = 0x83;
const SIMPLE_BLOCK = 0xa3;

/** Elements whose contents are read too: Segment, Tracks, a track and Cluster. */
const PARENTS = [0x18538067, 0x1654ae6b, TRACK, 0x1f43b675];

const SOUND = 2;
const KEYFRAME = 0x80;

/** A number of 1 to 8 bytes, where the zeros it starts with tell how many; `null` for no number. */
function readNumber(data: Uint8Array, at: number, keepMarker: boolean) {
	const length = Math.clz32(data[at]) - 23;
	if (!(length <= 8) || at + length > data.length) return null;
	let value = keepMarker ? data[at] : data[at] & (0xff >> length);
	for (let i = 1; i < length; i++) value = value * 256 + data[at + i];
	return { value, end: at + length };
}

export const isWebm = (data: Uint8Array) => readNumber(data, 0, true)?.value === EBML;

/**
 * Where the flags of the pieces of sound are that have to be marked; none in a file that is fine.
 * `null` when the data ends before the first piece of sound.
 */
export function unmarkedSound(data: Uint8Array): number[] | null {
	const sound = new Set<number>();
	const flags: number[] = [];
	let track = 0;
	let at = 0;
	while (at < data.length) {
		const id = readNumber(data, at, true);
		const size = id && readNumber(data, id.end, false);
		if (!size) break;
		const body = size.end;
		if (id.value === TRACK_NUMBER) track = data[body];
		else if (id.value === TRACK_TYPE && data[body] === SOUND) sound.add(track);
		else if (id.value === SIMPLE_BLOCK) {
			const number = readNumber(data, body, false);
			// The time takes two bytes.
			const place = number && number.end + 2;
			if (place && place < data.length && sound.has(number.value)) {
				if (data[place] & KEYFRAME) return [];
				flags.push(place);
			}
		}
		// The size of a parent may be unknown, so its contents are simply read on.
		at = PARENTS.includes(id.value) ? body : body + size.value;
	}
	return flags.length ? flags : null;
}

/** Marks them in the data itself. */
export function markSound(data: Uint8Array, flags: readonly number[]) {
	for (const place of flags) data[place] |= KEYFRAME;
}
