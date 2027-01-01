import { describe, expect, it } from 'vitest';
import { decodeKey, encodeKey, newCode, printedCode, qrText, readCode } from './key-code.ts';

const ALPHABET = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';

describe('Code of a key card', () => {
	it.each([
		new Uint8Array(32),
		new Uint8Array(32).fill(255),
		Uint8Array.from({ length: 32 }, (_, n) => n * 7)
	])('gives back the key it was made from', (key) => {
		const code = encodeKey(key);
		expect(code).toMatch(/^[0-9A-HJKMNP-TV-Z]{56}$/);
		expect(decodeKey(code)).toEqual(key);
	});

	it('is read as people write it, from a QR code and from a text file', () => {
		const code = encodeKey(Uint8Array.from({ length: 32 }, (_, n) => n));
		const handwritten = printedCode(code)
			.toLowerCase()
			.replaceAll('0', 'o')
			.replace('1', 'l')
			.replaceAll('-', ' – ');
		expect(readCode(` ${handwritten}\n`)).toBe(code);
		expect(readCode(qrText(code))).toBe(code);
		expect(readCode(`Memo: Key card\r\n\r\n${printedCode(code)}\r\n\r\nKeep it safe.`)).toBe(code);
		expect(readCode(printedCode(code).replace(/(.{24})-/g, '$1\n'))).toBe(code);
	});

	it('notices any wrong character and any two swapped neighbors', () => {
		const code = newCode();
		const wrong: string[] = [];
		for (let n = 0; n < code.length; n++) {
			for (const char of ALPHABET) wrong.push(code.slice(0, n) + char + code.slice(n + 1));
			wrong.push(code.slice(0, n) + (code[n + 1] ?? '') + code[n] + code.slice(n + 2));
		}
		expect(wrong.filter((text) => text !== code && readCode(text))).toEqual([]);
	});

	it.each(['', 'https://example.com', 'IO.GITHUB.DOMINIKCZ.MEMO:KEY:1:', 'U'.repeat(56)])(
		'is not “%s”',
		(text) => {
			expect(readCode(text)).toBeNull();
		}
	);
});
