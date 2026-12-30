import { createContext } from 'svelte';

/** The words a setting has to contain to be shown; set by the page and by its sections. */
export const [getFilter, setFilter] = createContext<{ readonly words: string[] }>();
