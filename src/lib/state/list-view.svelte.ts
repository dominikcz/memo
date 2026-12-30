/** What the main screen shows; survives opening the editor and returning to the list. */
import { SvelteSet } from 'svelte/reactivity';
import type { NoteView } from '../domain/list.ts';

export const selectedLabels = new SvelteSet<string>();

/** `view` is `null` until the user picks one, which means the default from the settings. */
export const listView = $state<{ view: NoteView | null; search: string }>({
	view: null,
	search: ''
});
