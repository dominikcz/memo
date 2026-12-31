/**
 * The language of the app. Texts live in `messages/`, one file per language, and are compiled to
 * the functions of `m`. What is here is needed besides them in more than one place.
 */
import { PRESET_COLORS } from './domain/palette.ts';
import { m } from './paraglide/messages.js';
import { baseLocale, getLocale, isLocale, locales, type Locale } from './paraglide/runtime.js';

/** Every language by its own name, so that anyone finds theirs. */
export const LANGUAGES: Record<Locale, string> = {
	en: 'English',
	cs: 'Čeština',
	de: 'Deutsch',
	fr: 'Français',
	pl: 'Polski',
	uk: 'Українська'
};

/** The first of the languages the user prefers, such as `pl-PL`, that the app speaks. */
export function preferredLocale(languages: readonly string[]): Locale {
	return languages.map((tag) => tag.split('-')[0].toLowerCase()).find(isLocale) ?? baseLocale;
}

/** For dates, numbers and sorting. English is the American one. */
export const formatLocale = () => (getLocale() === 'en' ? 'en-US' : getLocale());

/** Where in the documentation its version for the language in use is; the English one is on top. */
export const docsPath = () => (getLocale() === 'pl' ? 'pl/' : '');

/** How a color is referred to in words: by its name when it is a ready one, else by its code. */
export function colorName(value: string): string {
	const id = PRESET_COLORS[value.toLowerCase()];
	return id ? m[`colors.${id}`]() : value;
}

/** What marks a duplicate; first in the language in use, then as other languages wrote it. */
export const copyWords = () =>
	[getLocale(), ...locales].map((locale) => m['notes.copy']({}, { locale }));
