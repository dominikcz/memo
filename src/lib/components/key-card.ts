/** The key card: drawing, printing and saving it, and finding its code in a file or a camera. */
import encodeQR from 'qr';
import { fileFromDataUrl } from '../domain/files.ts';
import { codeGroups, printedCode, qrText, readCode } from '../domain/key-code.ts';
import { m } from '../paraglide/messages.js';
import { platform } from '../platform/registry.ts';
import { cardNumber } from '../storage/encryption.ts';

const WIDTH = 1000;
const MARGIN = 80;
const HEADER = 200;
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

const escape = (text: string) => text.replace(/[&<>"]/g, (char) => `&#${char.charCodeAt(0)};`);

const textAt = (x: number, y: number, font: string, text: string, more = '') =>
	`<text x="${x}" y="${y}" style="font:${font}" ${more}>${escape(text)}</text>`;

function qrPath(text: string, x: number, y: number) {
	// The margin of the code itself is what a reader needs around it.
	const rows = encodeQR(text, 'raw', { ecc: 'quartile', border: 2 });
	// Whole units, or thin lines would show between the squares.
	const size = Math.floor(QR_SIZE / rows.length);
	const offset = Math.floor((QR_SIZE - size * rows.length) / 2);
	const squares = rows.flatMap((row, r) =>
		row.map((dark, c) =>
			dark ? `M${x + offset + c * size} ${y + offset + r * size}h${size}v${size}h-${size}z` : ''
		)
	);
	return `<path d="${squares.join('')}"/>`;
}

/** The logo of `Logo.svelte`, in black. */
function logo(context: CanvasRenderingContext2D, x: number, y: number) {
	const round = LOGO * 0.31;
	const corner = LOGO * 0.09;
	const side = LOGO - 2 * round;
	const shape = `M${x + round} ${y}h${side}a${round} ${round} 0 0 1 ${round} ${round}v${side}a${round} ${round} 0 0 1 ${-round} ${round}h${corner + round - LOGO}a${corner} ${corner} 0 0 1 ${-corner} ${-corner}v${corner + round - LOGO}a${round} ${round} 0 0 1 ${round} ${-round}z`;
	const font = `700 ${LOGO * 0.74}px ${SANS}`;
	context.font = font;
	const { actualBoundingBoxAscent: height } = context.measureText('m');
	const letter = textAt(x + LOGO / 2, y + (LOGO + height) / 2, font, 'm', 'text-anchor="middle"');
	return `<path d="${shape}"/><g fill="#fff">${letter}</g>`;
}

export interface KeyCard {
	number: string;
	/** The card as a drawing, which stays sharp at any size and takes no time to make. */
	svg: string;
	width: number;
	height: number;
	/** The QR code of the card alone, to be shown on a screen. */
	qr: string;
}

/** Black on white, whatever the theme: it is made for a printer and should spare its ink. */
export async function keyCard(code: string): Promise<KeyCard> {
	const number = await cardNumber(code);
	// Only to measure texts; the drawing wraps no lines by itself.
	const context = document.createElement('canvas').getContext('2d')!;
	const textFont = `30px ${SANS}`;
	context.font = textFont;
	const notes = wrap(context, m['key_card.on_card'](), WIDTH - 2 * MARGIN);
	const codeTop = HEADER + 40 + QR_SIZE + 70;
	const notesTop = codeTop + 3 * CODE_LINE + 30;
	const height = notesTop + notes.length * LINE + 20;
	const groups = codeGroups(code);
	const lines: string[] = [];
	for (let at = 0; at < groups.length; at += CARD_COLUMNS) {
		lines.push(groups.slice(at, at + CARD_COLUMNS).join('-'));
	}
	const textLeft = MARGIN + LOGO + 32;
	const parts = [
		`<rect width="${WIDTH}" height="${height}" fill="#fff"/>`,
		// Where to cut it out.
		`<rect x="3" y="3" width="${WIDTH - 6}" height="${height - 6}" fill="none" stroke="#777" stroke-width="3" stroke-dasharray="18 12"/>`,
		logo(context, MARGIN, (HEADER - LOGO) / 2),
		textAt(textLeft, 94, `700 60px ${SANS}`, 'Memo'),
		textAt(textLeft, 152, `38px ${SANS}`, m['key_card.name']({ number })),
		`<path d="M${MARGIN} ${HEADER}h${WIDTH - 2 * MARGIN}" stroke="#000" stroke-width="3"/>`,
		qrPath(qrText(code), (WIDTH - QR_SIZE) / 2, HEADER + 40),
		...lines.map((line, n) =>
			textAt(WIDTH / 2, codeTop + n * CODE_LINE, `600 44px ${MONO}`, line, 'text-anchor="middle"')
		),
		...notes.map((line, n) => textAt(MARGIN, notesTop + n * LINE, textFont, line))
	];
	const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${WIDTH}" height="${height}" viewBox="0 0 ${WIDTH} ${height}">${parts.join('')}</svg>`;
	const qr = `<svg xmlns="http://www.w3.org/2000/svg" width="${QR_SIZE}" height="${QR_SIZE}" viewBox="0 0 ${QR_SIZE} ${QR_SIZE}"><rect width="${QR_SIZE}" height="${QR_SIZE}" fill="#fff"/>${qrPath(qrText(code), 0, 0)}</svg>`;
	return { number, svg, width: WIDTH, height, qr };
}

export const svgUrl = (svg: string) =>
	`data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;

/** The card as a PNG file, for those who keep it among their pictures. */
export async function keyCardPicture(code: string): Promise<File> {
	const { number, svg, width, height } = await keyCard(code);
	const drawing = new Image();
	drawing.src = svgUrl(svg);
	await drawing.decode();
	const canvas = Object.assign(document.createElement('canvas'), { width, height });
	canvas.getContext('2d')!.drawImage(drawing, 0, 0, width, height);
	const name = `memo-key-card-${number}.png`;
	const picture = fileFromDataUrl(canvas.toDataURL('image/png'), name);
	if (!picture.size) throw new Error('The browser made no picture');
	return picture;
}

export async function printKeyCard(code: string) {
	const { number, svg } = await keyCard(code);
	await platform().transfer.print({ name: `memo-key-card-${number}`, svg });
}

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
	let left = 0;
	let top = 0;
	if (source instanceof Blob) {
		try {
			picture = await createImageBitmap(source);
		} catch {
			return null;
		}
		({ width, height } = picture);
	} else {
		picture = source;
		// The preview is square, so only the middle of what the camera sees is searched.
		width = height = Math.min(source.videoWidth, source.videoHeight);
		left = (source.videoWidth - width) / 2;
		top = (source.videoHeight - height) / 2;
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
		const { canvas } = context;
		context.drawImage(picture, left, top, width, height, 0, 0, canvas.width, canvas.height);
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
