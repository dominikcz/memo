/**
 * The code on a key card: 256 random bits and a checksum, as 56 letters and digits that are hard
 * to confuse (the alphabet of Crockford). It may be copied by hand, so a mistake has to be noticed.
 */
const ALPHABET = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
const KEY_BYTES = 32;
const LENGTH = 56;
export const GROUP = 4;
export const GROUPS = LENGTH / GROUP;

/**
 * Tells the QR code of a key card of Memo from any other. Capital letters make a QR code smaller;
 * the number is the version of what follows.
 */
const QR_PREFIX = 'IO.GITHUB.DOMINIKCZ.MEMO:KEY:1:';

/**
 * The checksum is the remainder of the key. The divisor is a prime just below the 24 bits there
 * are for it, so one wrong character or two swapped neighbors always change the remainder.
 */
const CHECK_SPACE = 1n << 24n;
const CHECK_PRIME = CHECK_SPACE - 3n;

const toNumber = (bytes: Uint8Array) => bytes.reduce((sum, byte) => sum * 256n + BigInt(byte), 0n);

function write(number: bigint, length: number): string {
	let text = '';
	for (let n = 0; n < length; n++) {
		text = ALPHABET[Number(number % 32n)] + text;
		number /= 32n;
	}
	return text;
}

export function encodeKey(key: Uint8Array): string {
	const number = toNumber(key);
	return write(number * CHECK_SPACE + (number % CHECK_PRIME), LENGTH);
}

/** The key behind a code, `null` when it is none. */
export function decodeKey(code: string): Uint8Array<ArrayBuffer> | null {
	if (code.length !== LENGTH) return null;
	let value = 0n;
	for (const char of code) {
		const digit = ALPHABET.indexOf(char);
		if (digit < 0) return null;
		value = value * 32n + BigInt(digit);
	}
	let number = value / CHECK_SPACE;
	if (value % CHECK_SPACE !== number % CHECK_PRIME) return null;
	const key = new Uint8Array(KEY_BYTES);
	for (let n = KEY_BYTES - 1; n >= 0; n--) {
		key[n] = Number(number % 256n);
		number /= 256n;
	}
	return key;
}

/** What was written by hand, without separators and with look-alikes put right. */
export const tidyCode = (text: string) =>
	text
		.toUpperCase()
		.replace(/[\s\p{Pd}]/gu, '')
		.replaceAll('O', '0')
		.replace(/[IL]/g, '1');

/**
 * The code in what was typed, pasted, read from a QR code or from a text file, where it may have
 * a line of its own among others; `null` when there is none.
 */
export function readCode(text: string): string | null {
	for (const part of [text, ...text.split(/\r?\n/)]) {
		const code = tidyCode(part.toUpperCase().trim().replace(QR_PREFIX, ''));
		if (decodeKey(code)) return code;
	}
	return null;
}

export const newCode = () => encodeKey(crypto.getRandomValues(new Uint8Array(KEY_BYTES)));

export const codeGroups = (code: string) => code.match(/.{1,4}/g) ?? [];
export const printedCode = (code: string) => codeGroups(code).join('-');
export const qrText = (code: string) => QR_PREFIX + code;

/** What a card is called, from 40 bits: `WP9T-3K7D`. */
export const cardName = (bits: Uint8Array) => printedCode(write(toNumber(bits), 8));
