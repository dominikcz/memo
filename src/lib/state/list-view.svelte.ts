/** Filters and sorting survive opening the editor and returning to the list. */
import { SvelteSet } from 'svelte/reactivity';
import type { SortMode } from '../domain/list.ts';

export const listView = $state<{ sort: SortMode }>({ sort: 'updated' });

export const selectedLabels = new SvelteSet<string>();
