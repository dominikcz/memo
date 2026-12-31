/** The colors a note can be marked with; the user may change the set. */
import { contrast, isHexColor } from './color.ts';

export interface PaletteColor {
	/** What a note stores; never changes, so repainting keeps the notes marked. */
	id: string;
	value: string;
}

export const DEFAULT_COLORS: readonly PaletteColor[] = [
	{ id: 'red', value: '#e5484d' },
	{ id: 'orange', value: '#f76b15' },
	{ id: 'yellow', value: '#f5c518' },
	{ id: 'green', value: '#30a46c' },
	{ id: 'blue', value: '#3b82f6' },
	{ id: 'purple', value: '#8e4ec6' }
];

export const isColorId = (value: unknown): value is string =>
	typeof value === 'string' && /^[\w-]{1,40}$/.test(value);

export const findColor = (palette: readonly PaletteColor[], id: string | null) =>
	palette.find((color) => color.id === id) ?? null;

export const findColorByValue = (palette: readonly PaletteColor[], value: string) =>
	palette.find((color) => color.value.toLowerCase() === value.toLowerCase()) ?? null;

/** Ready shades offered when choosing a color, with the names screen readers say. */
export const PRESET_COLORS: Readonly<Record<string, string>> = {
	'#e5484d': 'red',
	'#f76b15': 'orange',
	'#ffa01c': 'amber',
	'#f5c518': 'yellow',
	'#99c31a': 'lime',
	'#46a758': 'grass green',
	'#30a46c': 'green',
	'#12a594': 'teal',
	'#00a2c7': 'cyan',
	'#0090ff': 'sky blue',
	'#3b82f6': 'blue',
	'#3e63dd': 'royal blue',
	'#6e56cf': 'violet',
	'#8e4ec6': 'purple',
	'#ab4aba': 'plum',
	'#d6409f': 'magenta',
	'#e93d82': 'pink',
	'#f2a2a8': 'light pink',
	'#a18072': 'light brown',
	'#7d5e54': 'brown',
	'#978365': 'sand',
	'#8b8d98': 'gray',
	'#60646c': 'slate',
	'#1f2328': 'black'
};

/** How a color is referred to in words: by its name when it is a ready one, else by its code. */
export const colorName = (value: string) => PRESET_COLORS[value.toLowerCase()] ?? value;

/**
 * The palette of a backup joined with the one here. A shade that is in both keeps the id used
 * here, and the colors in `used` stay, so that no note loses its color.
 */
export function mergePalettes(
	current: readonly PaletteColor[],
	restored: readonly PaletteColor[],
	used: ReadonlySet<string | null>
): PaletteColor[] {
	const taken = new Set(restored.map((color) => color.id));
	const merged = restored.map(({ id, value }) => {
		if (current.some((color) => color.id === id)) return { id, value };
		const same = current.find(
			(color) => !taken.has(color.id) && color.value.toLowerCase() === value.toLowerCase()
		);
		if (!same) return { id, value };
		taken.add(same.id);
		return { id: same.id, value };
	});
	const kept = current.filter(
		(color) => used.has(color.id) && !merged.some((other) => other.id === color.id)
	);
	return [...merged, ...kept];
}

/** `null` when the stored value is not a palette; an empty palette is a valid choice. */
export function parsePalette(value: unknown): PaletteColor[] | null {
	if (!Array.isArray(value)) return null;
	const ids = new Set<string>();
	const palette: PaletteColor[] = [];
	for (const entry of value as Partial<PaletteColor>[]) {
		const { id, value: hex } = entry ?? {};
		if (!isColorId(id) || ids.has(id) || !isHexColor(hex)) return null;
		ids.add(id);
		palette.push({ id, value: hex });
	}
	return palette;
}

/** Text on a card filled with the color, with a contrast of at least 4.5:1. */
export function inkFor(value: string): string {
	return ['#101114', '#ffffff'].find((ink) => contrast(value, ink) >= 4.5) ?? '#000000';
}
