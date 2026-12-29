import { browser } from '$app/env';
import { notices } from './notices.svelte.ts';

export const THEMES = { system: 'System', light: 'Light', dark: 'Dark' } as const;
export const FONTS = { sans: 'Sans-serif', serif: 'Serif', mono: 'Monospace' } as const;
export const SIZES = { 14: 'Small', 16: 'Medium', 18: 'Large', 20: 'Extra large' } as const;

export interface Settings {
	theme: keyof typeof THEMES;
	font: keyof typeof FONTS;
	size: keyof typeof SIZES;
}

/** The script in `app.html` reads the same key so the theme applies before the first render. */
const KEY = 'memo:settings';

function load(): Settings {
	const defaults: Settings = { theme: 'system', font: 'sans', size: 16 };
	if (!browser) return defaults;
	try {
		const stored = JSON.parse(localStorage.getItem(KEY) ?? '{}') as Partial<Settings>;
		return {
			theme: stored.theme && stored.theme in THEMES ? stored.theme : defaults.theme,
			font: stored.font && stored.font in FONTS ? stored.font : defaults.font,
			size: stored.size && stored.size in SIZES ? stored.size : defaults.size
		};
	} catch (error) {
		notices.error('Failed to read the settings, defaults are used', error);
		return defaults;
	}
}

export const settings = $state<Settings>(load());

export function updateSettings(change: Partial<Settings>) {
	Object.assign(settings, change);
	const root = document.documentElement;
	root.dataset.theme = settings.theme;
	root.dataset.font = settings.font;
	root.style.fontSize = `${settings.size}px`;
	try {
		localStorage.setItem(KEY, JSON.stringify(settings));
	} catch (error) {
		notices.error('Failed to save the settings', error);
	}
}
