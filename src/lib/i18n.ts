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

/** What the setting of the dictation language says until another one is picked. */
export const LANGUAGE_OF_APP = 'app';

/** Browsers do not tell what their speech services understand; these are the common ones. */
// prettier-ignore
export const DICTATION_LANGUAGES = [
	'ar-SA', 'bg-BG', 'ca-ES', 'cs-CZ', 'da-DK', 'de-DE', 'de-AT', 'de-CH', 'el-GR', 'en-US', 'en-GB',
	'en-AU', 'en-CA', 'en-IE', 'en-IN', 'en-NZ', 'es-ES', 'es-AR', 'es-MX', 'et-EE', 'fi-FI', 'fr-FR',
	'fr-BE', 'fr-CA', 'fr-CH', 'he-IL', 'hi-IN', 'hr-HR', 'hu-HU', 'id-ID', 'it-IT', 'ja-JP', 'ko-KR',
	'lt-LT', 'lv-LV', 'nb-NO', 'nl-NL', 'nl-BE', 'pl-PL', 'pt-PT', 'pt-BR', 'ro-RO', 'sk-SK', 'sl-SI',
	'sr-RS', 'sv-SE', 'th-TH', 'tr-TR', 'uk-UA', 'vi-VN', 'zh-CN', 'zh-TW'
];

const languageOf = (tag: string) => tag.split('-')[0].toLowerCase();

/** The dictation languages by their own names, with the country where there is more than one. */
export function dictationLanguages(): { tag: string; name: string }[] {
	const named = DICTATION_LANGUAGES.map((tag) => {
		const variants = DICTATION_LANGUAGES.filter((other) => languageOf(other) === languageOf(tag));
		const names = new Intl.DisplayNames([tag], { type: 'language', languageDisplay: 'standard' });
		const name = names.of(variants.length > 1 ? tag : languageOf(tag)) ?? tag;
		return { tag, name: name[0].toLocaleUpperCase(tag) + name.slice(1) };
	});
	const { compare } = new Intl.Collator(formatLocale());
	return named.sort((a, b) => compare(a.name, b.name));
}

/**
 * What dictation listens for. The language of the app is taken in the variant the user prefers,
 * such as `en-GB`, if any of the `languages` of the browser tells it.
 */
export function speechLocale(chosen: string, languages: readonly string[], app = getLocale()) {
	if (chosen !== LANGUAGE_OF_APP) return chosen;
	const ofApp = (tag: string) => tag.includes('-') && languageOf(tag) === app;
	return languages.find(ofApp) ?? DICTATION_LANGUAGES.find(ofApp)!;
}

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
