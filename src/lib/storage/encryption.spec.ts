import { describe, expect, it } from 'vitest';
import { encodeKey, newCode } from '../domain/key-code.ts';
import {
	cardNumber,
	decryptBackup,
	encryptBackup,
	isEncrypted,
	neededCard,
	opensBackup
} from './encryption.ts';

const MIB = 1 << 20;
const TAG = 16;

const lock = async (data: Uint8Array<ArrayBuffer>, code: string) =>
	new Uint8Array(await new Blob(await encryptBackup(data, code)).arrayBuffer());

const bytes = (length: number) => Uint8Array.from({ length }, (_, n) => (n * 31) % 251);

describe('Encrypted backups', () => {
	// Backups are kept for years, so this has to pass in every later version as it is.
	it('opens a file made by the first version', async () => {
		const code = encodeKey(Uint8Array.from({ length: 32 }, (_, n) => n));
		const file = Uint8Array.from(
			atob(
				'aW8uZ2l0aHViLmRvbWluaWtjei5tZW1vOmJhY2t1cAEAAACQeyJrZXlzIjpbeyJraW5kIjoiY2FyZCIsIm51bWJlciI6IjdZVDgtOEpIMSIsIml2IjoiL0wrakZoVTVXL1NNZ1pBRiIsImtleSI6Ik1TOWhBZjJ6anJQUzN1c2drazl5NGhtUTM2TGV3amREUjZWdHA1UXNZTkhaZWdCRTVaUnJaTElBSGNtSG1MdlQifV19jA10G8hcVLZziufF+n05O5d8fkpCFIzSpFdFsCZdSQ=='
			),
			(char) => char.charCodeAt(0)
		);

		expect(isEncrypted(file)).toBe(true);
		expect(neededCard(file)).toBe('7YT8-8JH1');
		expect(await cardNumber(code)).toBe('7YT8-8JH1');
		expect(new TextDecoder().decode(await decryptBackup(file, code))).toBe('Memo, version 1');
	});

	it.each([0, 1, MIB, MIB + 1, 2 * MIB])('gives back %i bytes', async (length) => {
		const code = newCode();
		const data = bytes(length);
		const opened = await decryptBackup(await lock(data, code), code);
		expect(Buffer.compare(opened, data)).toBe(0);
	});

	it('opens with its card only, whatever the number says', async () => {
		const [code, other] = [newCode(), newCode()];
		const file = await lock(bytes(100), code);
		expect(await opensBackup(file, code)).toBe(true);
		expect(await opensBackup(file, other)).toBe(false);
		await expect(decryptBackup(file, other)).rejects.toThrow('does not open');
	});

	it('notices any change, a missing end and swapped pieces', async () => {
		const code = newCode();
		const file = await lock(bytes(2 * MIB), code);
		const start = file.length - 2 * (MIB + TAG);
		const flipped = (at: number) => file.map((byte, n) => (n === at ? byte ^ 1 : byte));
		const piece = (n: number) =>
			file.subarray(start + n * (MIB + TAG), start + (n + 1) * (MIB + TAG));
		const swapped = new Uint8Array(file);
		swapped.set(piece(1), start);
		swapped.set(piece(0), start + MIB + TAG);

		const changed = [
			flipped(start),
			flipped(file.length - 1),
			file.slice(0, start + MIB + TAG),
			file.slice(0, -1),
			file.slice(0, 20),
			swapped
		];
		for (const data of changed) {
			await expect(decryptBackup(data, code)).rejects.toMatchObject({ reason: 'damaged' });
		}
	});

	it('notices a change in the header', async () => {
		const code = newCode();
		const file = await lock(bytes(100), code);
		const text = Buffer.from(file).toString('latin1');
		// Another number of the card is valid JSON, and the card still opens it.
		const at = text.indexOf('"number":"') + 10;
		file[at] = file[at] === 65 ? 66 : 65;
		expect(await opensBackup(file, code)).toBe(true);
		await expect(decryptBackup(file, code)).rejects.toMatchObject({ reason: 'damaged' });
	});

	it('tells a file of a newer version from a damaged one', async () => {
		const file = await lock(bytes(10), newCode());
		file['io.github.dominikcz.memo:backup'.length] = 2;
		expect(() => neededCard(file)).toThrow(expect.objectContaining({ reason: 'newer' }) as Error);
	});
});
