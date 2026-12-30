/**
 * The user may pick any accent color, so the shades used on screen are adjusted
 * until they stay readable on the light and on the dark theme.
 */
export const ACCENTS = {
	'#2f52c4': 'Blue',
	'#0f766e': 'Teal',
	'#2e7d32': 'Green',
	'#9d5c2d': 'Brown',
	'#c2410c': 'Orange',
	'#b0255f': 'Raspberry',
	'#7040b8': 'Purple',
	'#55555c': 'Graphite'
} as const;

export const DEFAULT_ACCENT = '#2f52c4';

/** Surfaces the accent is drawn on; the same values as `--surface` / `--bg` in `app.css`. */
const LIGHT_BACKGROUND = '#f5f5f2';
const DARK_BACKGROUND = '#1d1d21';
/** WCAG AA for normal text. */
const MIN_CONTRAST = 4.5;

export const isHexColor = (value: unknown): value is string =>
	typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value);

type Rgb = [number, number, number];

const toRgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as Rgb;

const toHex = (rgb: Rgb) =>
	`#${rgb.map((c) => Math.round(c).toString(16).padStart(2, '0')).join('')}`;

function luminance(rgb: Rgb): number {
	const [r, g, b] = rgb.map((channel) => {
		const c = channel / 255;
		return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
	});
	return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrast(a: string, b: string): number {
	const [high, low] = [luminance(toRgb(a)), luminance(toRgb(b))].sort((x, y) => y - x);
	return (high + 0.05) / (low + 0.05);
}

/** Mixes the color towards black or white until it stands out from the background. */
function readableOn(color: string, background: string, towards: 0 | 255): string {
	for (let share = 0; share < 1; share += 0.04) {
		const mixed = toHex(toRgb(color).map((c) => c + (towards - c) * share) as Rgb);
		if (contrast(mixed, background) >= MIN_CONTRAST) return mixed;
	}
	return towards ? '#ffffff' : '#000000';
}

export const accentTones = (color: string) => ({
	light: readableOn(color, LIGHT_BACKGROUND, 0),
	dark: readableOn(color, DARK_BACKGROUND, 255)
});
