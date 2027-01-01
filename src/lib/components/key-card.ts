/** The key card: drawing and printing it, and finding its code in a file or a camera. */
import encodeQR from 'qr';
import { accentTones } from '../domain/color.ts';
import { codeGroups, printedCode, qrText, readCode } from '../domain/key-code.ts';
import { m } from '../paraglide/messages.js';
import { platform } from '../platform/registry.ts';
import { settings } from '../state/settings.svelte.ts';
import { cardNumber } from '../storage/encryption.ts';

const WIDTH = 1000;
const MARGIN = 80;
const BAND = 200;
const LOGO = 112;
const QR_SIZE = 560;
const LINE = 44;
const CODE_LINE = 64;
/** Groups of the code in a line; the boxes for typing it are laid out in the same way. */
export const CARD_COLUMNS = 5;
const SANS = "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif";
const MONO = "ui-monospace, 'Cascadia Code', Consolas, monospace";

function wrap(context: CanvasRenderingContext2D, text: string, width: number): string[] {
	const lines = [''];
	for (const word of text.split(' ')) {
		const longer = `${lines.at(-1)} ${word}`.trim();
		if (context.measureText(longer).width <= width) lines[lines.length - 1] = longer;
		else lines.push(word);
	}
	return lines;
}

function drawQR(context: CanvasRenderingContext2D, text: string, x: number, y: number) {
	// The margin of the code itself is what a reader needs around it.
	const rows = encodeQR(text, 'raw', { ecc: 'quartile', border: 2 });
	// Whole pixels, or thin lines would show between the squares.
	const size = Math.floor(QR_SIZE / rows.length);
	const offset = Math.floor((QR_SIZE - size * rows.length) / 2);
	rows.forEach((row, r) =>
		row.forEach((dark, c) => {
			if (dark) context.fillRect(x + offset + c * size, y + offset + r * size, size, size);
		})
	);
}

/** The logo of `Logo.svelte`, in the colors of the band it lies on. */
function drawLogo(context: CanvasRenderingContext2D, x: number, y: number, accent: string) {
	const round = LOGO * 0.31;
	context.fillStyle = '#ffffff';
	context.beginPath();
	context.roundRect(x, y, LOGO, LOGO, [round, round, round, LOGO * 0.09]);
	context.fill();
	context.fillStyle = accent;
	context.textAlign = 'center';
	context.textBaseline = 'alphabetic';
	context.font = `700 ${LOGO * 0.74}px ${SANS}`;
	const { actualBoundingBoxAscent: height } = context.measureText('m');
	context.fillText('m', x + LOGO / 2, y + (LOGO + height) / 2);
	context.textAlign = 'left';
	context.textBaseline = 'middle';
}

/** Always black on white, whatever the theme: it is made for a printer. */
export async function drawKeyCard(code: string): Promise<File> {
	const number = await cardNumber(code);
	const canvas = document.createElement('canvas');
	const context = canvas.getContext('2d')!;
	const textFont = `30px ${SANS}`;
	context.font = textFont;
	const notes = wrap(context, m['key_card.on_card'](), WIDTH - 2 * MARGIN);
	const codeTop = BAND + 50 + QR_SIZE + 70;
	const notesTop = codeTop + 3 * CODE_LINE + 30;
	canvas.width = WIDTH;
	canvas.height = notesTop + notes.length * LINE + 40;

	context.fillStyle = '#ffffff';
	context.fillRect(0, 0, WIDTH, canvas.height);
	const accent = accentTones(settings.accent).light;
	context.fillStyle = accent;
	context.fillRect(0, 0, WIDTH, BAND);
	drawLogo(context, MARGIN, (BAND - LOGO) / 2, accent);
	const textLeft = MARGIN + LOGO + 32;
	context.fillStyle = '#ffffff';
	context.font = `700 60px ${SANS}`;
	context.fillText('Memo', textLeft, 74);
	context.font = `38px ${SANS}`;
	context.fillText(m['key_card.name']({ number }), textLeft, 136);

	context.fillStyle = '#000000';
	drawQR(context, qrText(code), (WIDTH - QR_SIZE) / 2, BAND + 50);
	context.textAlign = 'center';
	context.font = `600 44px ${MONO}`;
	const groups = codeGroups(code);
	for (let row = 0; row * CARD_COLUMNS < groups.length; row++) {
		const line = groups.slice(row * CARD_COLUMNS, (row + 1) * CARD_COLUMNS).join('-');
		context.fillText(line, WIDTH / 2, codeTop + row * CODE_LINE);
	}
	context.textAlign = 'left';
	context.font = textFont;
	notes.forEach((line, n) => context.fillText(line, MARGIN, notesTop + n * LINE));

	const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
	if (!blob) throw new Error('The browser made no picture');
	return new File([blob], `memo-key-card-${number}.png`, { type: 'image/png' });
}

export const printKeyCard = async (code: string) =>
	platform().transfer.print(await drawKeyCard(code));

/** The code for those who keep it in a file or print it in their own way. */
export async function writeKeyCard(code: string): Promise<File> {
	const number = await cardNumber(code);
	const text = [
		`Memo: ${m['key_card.name']({ number })}`,
		printedCode(code),
		m['key_card.on_card']()
	];
	return new File([`${text.join('\n\n')}\n`], `memo-key-card-${number}.txt`, {
		type: 'text/plain'
	});
}

/** More than any text with a code has; what is larger is read as a picture only. */
const MAX_TEXT = 10_000;

/** The code of a key card in a picture or in a text file, `null` when there is none. */
export async function findCodeInFile(file: Blob): Promise<string | null> {
	const text = file.size <= MAX_TEXT && !file.type.startsWith('image/') ? await file.text() : '';
	return readCode(text) ?? findCode(file);
}

/** Longer sides to try: a code is found faster in a small picture, and a tiny one in a large. */
const SIDES = [800, 1600, 3000];

/** The code of a key card seen in a picture or in what a camera shows now; `null` for none. */
export async function findCode(source: Blob | HTMLVideoElement): Promise<string | null> {
	// Loaded on demand, as few people ever need it.
	const { default: decodeQR } = await import('qr/decode.js');
	let picture: ImageBitmap | HTMLVideoElement;
	let width: number;
	let height: number;
	if (source instanceof Blob) {
		try {
			picture = await createImageBitmap(source);
		} catch {
			return null;
		}
		({ width, height } = picture);
	} else {
		picture = source;
		width = source.videoWidth;
		height = source.videoHeight;
	}
	const longer = Math.max(width, height);
	if (!longer) return null;
	const context = document.createElement('canvas').getContext('2d', { willReadFrequently: true })!;
	// A camera gives the next picture soon, so one try is enough.
	const sides = source instanceof Blob ? SIDES : SIDES.slice(0, 1);
	for (const side of sides.filter((side, n) => n === 0 || SIDES[n - 1] < longer)) {
		const scale = Math.min(1, side / longer);
		context.canvas.width = Math.round(width * scale);
		context.canvas.height = Math.round(height * scale);
		context.drawImage(picture, 0, 0, context.canvas.width, context.canvas.height);
		const pixels = context.getImageData(0, 0, context.canvas.width, context.canvas.height);
		try {
			const code = readCode(decodeQR(pixels));
			if (code) return code;
		} catch {
			// This is how the library says that it sees no QR code.
		}
	}
	return null;
}
