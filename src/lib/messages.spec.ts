import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { parse } from 'yaml';
import {
	dictationLanguages,
	formatLocale,
	LANGUAGES,
	preferredLocale,
	speechLocale
} from './i18n.ts';
import { m } from './paraglide/messages.js';
import { baseLocale, locales, type Locale } from './paraglide/runtime.js';

/** The forms of a text by plural category, or one form under an empty name. */
type Forms = Record<string, string>;

const CATEGORIES = ['zero', 'one', 'two', 'few', 'many', 'other'];

function flatten(value: object, prefix = ''): [string, Forms][] {
	return Object.entries(value).flatMap(([key, entry]: [string, unknown]): [string, Forms][] => {
		if (entry === null || typeof entry !== 'object') return [[prefix + key, { '': String(entry) }]];
		const plural = Object.keys(entry).every((name) => CATEGORIES.includes(name));
		return plural ? [[prefix + key, entry as Forms]] : flatten(entry, `${prefix}${key}.`);
	});
}

const read = (locale: Locale) =>
	new Map(flatten(parse(readFileSync(`messages/${locale}.yaml`, 'utf8')) as object));
const parameters = (forms: Forms) =>
	[...new Set(Object.values(forms).flatMap((text) => text.match(/\{[^}]*\}/g) ?? []))].sort();
const isPlural = (forms: Forms) => !('' in forms);

const base = read(baseLocale);

describe.each(locales)('Texts in “%s”', (locale) => {
	const texts = read(locale);

	it('has every text and no other', () => {
		expect([...texts.keys()].sort()).toEqual([...base.keys()].sort());
	});

	it('leaves nothing empty and uses the parameters of the English text', () => {
		const wrong = [...texts].filter(
			([key, forms]) =>
				Object.values(forms).some((text) => !text.trim()) ||
				parameters(forms).join() !== parameters(base.get(key) ?? {}).join()
		);
		expect(wrong).toEqual([]);
	});

	// Counts are whole numbers, so “many” or “other” would be for fractions only (or for millions).
	// “other” is what Paraglide falls back to, so it is the one that stays.
	it('has each plural form that whole numbers need where English has a plural', () => {
		const { pluralCategories } = new Intl.PluralRules(locale).resolvedOptions();
		const needed = pluralCategories.filter((category) => category !== 'many');
		const wrong = [...texts].filter(([key, forms]) => {
			const plural = isPlural(base.get(key) ?? {});
			const names = plural ? needed : [''];
			return Object.keys(forms).sort().join() !== [...names].sort().join();
		});
		expect(wrong).toEqual([]);
	});

	// A plugin that cannot be loaded leaves the app without texts, and the build says nothing.
	it('is what the app shows', () => {
		expect(m['common.settings']({}, { locale })).toBe(texts.get('common.settings')!['']);
		expect(m['notes.count']({ count: 5 }, { locale })).toBe(
			texts.get('notes.count')!.other.replace('{count}', '5')
		);
	});
});

describe('Languages', () => {
	it('offers every language', () => {
		expect(Object.keys(LANGUAGES).sort()).toEqual([...locales].sort());
	});

	it.each([
		[['pl-PL', 'en-US'], 'pl'],
		[['ja', 'de-AT'], 'de'],
		[['ja'], 'en'],
		[[], 'en']
	])('takes the first language the app speaks of %j', (languages, expected) => {
		expect(preferredLocale(languages)).toBe(expected);
	});

	it.each([
		['app', ['en-US', 'pl-PL'], 'pl', 'pl-PL'],
		['app', ['de-CH', 'de-DE'], 'de', 'de-CH'],
		['app', ['pl', 'en-US'], 'pl', 'pl-PL'],
		['app', ['ja'], 'uk', 'uk-UA'],
		['it-IT', ['pl-PL'], 'pl', 'it-IT']
	] as const)(
		'with %s, %j and the app in %s listens for %s',
		(chosen, languages, app, expected) => {
			expect(speechLocale(chosen, languages, app)).toBe(expected);
		}
	);

	it('names each dictation language, telling the variants apart', () => {
		const names = dictationLanguages().map(({ name }) => name);
		expect(names).toEqual(expect.arrayContaining(['Polski', 'Deutsch (Österreich)']));
		expect(new Set(names).size).toBe(names.length);
	});

	it('writes dates in American English', () => {
		expect(formatLocale()).toBe('en-US');
	});
});
