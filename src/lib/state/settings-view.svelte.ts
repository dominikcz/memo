/** Folded sections of the settings stay folded until the app is reloaded. */
import { SvelteSet } from 'svelte/reactivity';

export const collapsedSections = new SvelteSet<string>();
