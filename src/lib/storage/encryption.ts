/**
 * Encrypted backups. The format is described in TECHNICAL.md; files made with it are out of our
 * reach, so a change needs a new version and the old one has to be read forever.
 *
 * Each file has a random key of its own, which the header holds locked with the key card. Another
 * way of opening a backup can thus be added to `keys` without touching the rest.
 */
import { cardName, decodeKey } from '../domain/key-code.ts';
import type { Progressed } from '../platform/types.ts';

type Bytes = Uint8Array<ArrayBuffer>;

const MAGIC = new TextEncoder().encode('io.github.dominikcz.memo:backup');
const VERSION = 1;
/** The magic, the version and the length of the header. */
const PREFIX = MAGIC.length + 1 + 4;
const MAX_HEADER = 1 << 16;
const CHUNK = 1 << 20;
const TAG = 16;
const AES = 'AES-GCM';

interface CardLock {
	kind: 'card';
	/** The number of the card, to say which one is needed. */
	number: string;
	iv: string;
	key: string;
}

/** `newer` when the file comes from a version of Memo that does it in another way. */
type Reason = 'damaged' | 'newer';

export class EncryptedBackupError extends Error {
	readonly reason: Reason;

	constructor(reason: Reason, options?: ErrorOptions) {
		super(`Encrypted backup: ${reason}`, options);
		this.reason = reason;
	}
}

const toBase64 = (bytes: Uint8Array) => btoa(String.fromCharCode(...bytes));
const fromBase64 = (text: string) => Uint8Array.from(atob(text), (char) => char.charCodeAt(0));

async function secretOf(code: string) {
	const key = decodeKey(code);
	if (!key) throw new Error('Not a code of a key card');
	return crypto.subtle.importKey('raw', key, 'HKDF', false, ['deriveBits', 'deriveKey']);
}

const hkdf = (purpose: string) => ({
	name: 'HKDF',
	hash: 'SHA-256',
	salt: new Uint8Array(),
	info: new TextEncoder().encode(`io.github.dominikcz.memo:${purpose}:1`)
});

/** What a card is called. It is worked out from the key, but does not help to find it. */
export async function cardNumber(code: string): Promise<string> {
	const bits = await crypto.subtle.deriveBits(hkdf('card-number'), await secretOf(code), 40);
	return cardName(new Uint8Array(bits));
}

const lockOf = async (code: string) =>
	crypto.subtle.deriveKey(
		hkdf('card-lock'),
		await secretOf(code),
		{ name: AES, length: 256 },
		false,
		['encrypt', 'decrypt']
	);

/**
 * The place of a piece is a part of its nonce, and so is being the last one: pieces cannot be
 * swapped nor the end cut off unnoticed. The key is used for one file only, so none repeats.
 */
function pieceParams(index: number, last: boolean, head: Bytes) {
	const iv = new Uint8Array(12);
	new DataView(iv.buffer).setUint32(7, index);
	iv[11] = last ? 1 : 0;
	return { name: AES, iv, additionalData: head };
}

export const isEncrypted = (data: Uint8Array) => MAGIC.every((byte, index) => data[index] === byte);

export async function encryptBackup(
	data: Bytes,
	code: string,
	onprogress?: Progressed
): Promise<Bytes[]> {
	const fileKey = crypto.getRandomValues(new Uint8Array(32));
	const iv = crypto.getRandomValues(new Uint8Array(12));
	const locked = await crypto.subtle.encrypt({ name: AES, iv }, await lockOf(code), fileKey);
	const lock: CardLock = {
		kind: 'card',
		number: await cardNumber(code),
		iv: toBase64(iv),
		key: toBase64(new Uint8Array(locked))
	};
	const header = new TextEncoder().encode(JSON.stringify({ keys: [lock] }));
	const head = new Uint8Array(PREFIX + header.length);
	head.set(MAGIC);
	head[MAGIC.length] = VERSION;
	new DataView(head.buffer).setUint32(MAGIC.length + 1, header.length);
	head.set(header, PREFIX);

	const key = await crypto.subtle.importKey('raw', fileKey, AES, false, ['encrypt']);
	const parts = [head];
	const count = Math.max(1, Math.ceil(data.length / CHUNK));
	for (let index = 0; index < count; index++) {
		const piece = data.subarray(index * CHUNK, (index + 1) * CHUNK);
		const params = pieceParams(index, index === count - 1, head);
		parts.push(new Uint8Array(await crypto.subtle.encrypt(params, key, piece)));
		onprogress?.((index + 1) / count);
	}
	return parts;
}

const isCardLock = (value: unknown): value is CardLock => {
	const lock = value as Partial<Record<keyof CardLock, unknown>> | null;
	return (
		lock?.kind === 'card' &&
		[lock.number, lock.iv, lock.key].every((field) => typeof field === 'string')
	);
};

function readHead(data: Bytes): { lock: CardLock; length: number } {
	if (data.length < PREFIX) throw new EncryptedBackupError('damaged');
	if (data[MAGIC.length] !== VERSION) throw new EncryptedBackupError('newer');
	const size = new DataView(data.buffer, data.byteOffset).getUint32(MAGIC.length + 1);
	const length = PREFIX + size;
	if (size > MAX_HEADER || data.length < length + TAG) throw new EncryptedBackupError('damaged');
	let keys: unknown;
	try {
		const text = new TextDecoder().decode(data.subarray(PREFIX, length));
		({ keys } = JSON.parse(text) as { keys?: unknown });
	} catch (error) {
		throw new EncryptedBackupError('damaged', { cause: error });
	}
	const lock = Array.isArray(keys) ? keys.find(isCardLock) : undefined;
	if (!lock) throw new EncryptedBackupError('damaged');
	return { lock, length };
}

/** The number of the card that opens the backup. */
export const neededCard = (data: Bytes) => readHead(data).lock.number;

/** The key of the file, `null` when the card does not open it. */
async function unlock(lock: CardLock, code: string): Promise<CryptoKey | null> {
	const cardKey = await lockOf(code);
	try {
		const params = { name: AES, iv: fromBase64(lock.iv) };
		const key = await crypto.subtle.decrypt(params, cardKey, fromBase64(lock.key));
		return await crypto.subtle.importKey('raw', key, AES, false, ['decrypt']);
	} catch {
		return null;
	}
}

/** The number is only a hint, as two cards may have the same one; this is the proof. */
export const opensBackup = async (data: Bytes, code: string) =>
	!!(await unlock(readHead(data).lock, code));

/** The card has to be one that `opensBackup`. */
export async function decryptBackup(
	data: Bytes,
	code: string,
	onprogress?: Progressed
): Promise<Bytes> {
	const { lock, length } = readHead(data);
	const key = await unlock(lock, code);
	if (!key) throw new Error('The key card does not open this backup');
	const head = data.subarray(0, length);
	const sealed = data.subarray(length);
	const count = Math.ceil(sealed.length / (CHUNK + TAG));
	try {
		const opened = new Uint8Array(sealed.length - count * TAG);
		for (let index = 0; index < count; index++) {
			const piece = sealed.subarray(index * (CHUNK + TAG), (index + 1) * (CHUNK + TAG));
			const params = pieceParams(index, index === count - 1, head);
			opened.set(new Uint8Array(await crypto.subtle.decrypt(params, key, piece)), index * CHUNK);
			onprogress?.((index + 1) / count);
		}
		return opened;
	} catch (error) {
		throw new EncryptedBackupError('damaged', { cause: error });
	}
}
