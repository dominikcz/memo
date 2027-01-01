/**
 * The licenses of the libraries in a build, for the page that shows them. The list is made from
 * the modules that ended up in it, so it needs no care when a library is added or removed.
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Plugin } from 'vite';
import packageInfo from './package.json' with { type: 'json' };

export interface LicensedPart {
	/** More than one when they share the text. */
	names: string[];
	license: string;
	/** Where the source is. */
	url?: string;
	/** Missing when the package has no such file. */
	text?: string;
}

const MODULE = 'virtual:licenses';
const PLACEHOLDER = '__LICENSES__';

/** Its code is generated into `src`, so no module shows it. */
const GENERATED = ['@inlang/paraglide-js'];

/** Libraries Gradle adds to the Android app; see `gradlew :app:dependencies`. */
const ANDROID: (Omit<LicensedPart, 'text'> & { file: string })[] = [
	{
		names: ['AndroidX', 'Gson', 'Guava', 'JetBrains annotations', 'JSpecify', 'Kotlin', 'Tink'],
		license: 'Apache-2.0',
		url: 'https://github.com/androidx/androidx',
		file: 'Apache-2.0.txt'
	},
	{
		names: ['LibTomCrypt (in SQLCipher)'],
		license: 'Unlicense',
		url: 'https://github.com/libtom/libtomcrypt',
		file: 'libtomcrypt.txt'
	},
	{
		names: ['SQLCipher for Android'],
		license: 'BSD-3-Clause',
		url: 'https://github.com/sqlcipher/sqlcipher-android',
		file: 'sqlcipher.txt'
	},
	{
		names: ['Ionic Filesystem for Android'],
		license: 'MIT',
		url: 'https://github.com/ionic-team/ion-android-filesystem',
		file: 'ion-android-filesystem.txt'
	}
];

const read = (path: string) => readFileSync(path, 'utf8').replaceAll('\r\n', '\n').trim();

interface Manifest {
	name: string;
	version: string;
	license?: string;
	homepage?: string;
	repository?: string | { url: string };
}

function describe(folder: string): LicensedPart {
	const manifest = JSON.parse(read(join(folder, 'package.json'))) as Manifest;
	const { name, version, license = '', homepage, repository } = manifest;
	const source = typeof repository === 'string' ? repository : repository?.url;
	const url = source
		?.replace(/^git\+|\.git$/g, '')
		.replace(/^(git|ssh):\/\/(git@)?/, 'https://')
		.replace(/^(github:)?([\w.-]+\/[\w.-]+)$/, 'https://github.com/$2');
	const file = readdirSync(folder).find((entry) => /^(licen[cs]e|copying)/i.test(entry));
	return {
		names: [`${name} ${version}`],
		license,
		url: url?.startsWith('https://') ? url : homepage,
		text: file && read(join(folder, file))
	};
}

/** The folder of the package a module comes from. */
const packageOf = (id: string) =>
	/^.*[\\/]node_modules[\\/](?:@[^\\/]+[\\/])?[^\\/]+/.exec(id.replace(/^\0/, ''))?.[0];

/** Packages by the same author often have one text. */
function merge(parts: LicensedPart[]): LicensedPart[] {
	const merged = new Map<string, LicensedPart>();
	for (const part of parts) {
		const key = part.text ? `${part.text}\n${part.url}` : part.names[0];
		const known = merged.get(key);
		if (known) known.names.push(...part.names);
		else merged.set(key, { ...part, names: [...part.names] });
	}
	return [...merged.values()];
}

function partsOf(modules: Iterable<string>, android: boolean): LicensedPart[] {
	const folders = new Set(GENERATED.map((name) => join('node_modules', name)));
	const add = (folder: string) => {
		if (existsSync(join(folder, 'package.json'))) folders.add(folder);
	};
	for (const id of modules) {
		const folder = packageOf(id);
		if (folder) add(folder);
	}
	// Most of a plugin is native code, which no module shows.
	if (android) {
		for (const name of Object.keys(packageInfo.dependencies)) {
			const folder = join('node_modules', name);
			if (existsSync(join(folder, 'android')) || name === '@capacitor/android') add(folder);
		}
	}
	const unique = new Map([...folders].map(describe).map((part) => [part.names[0], part]));
	const packages = [...unique.values()].sort((a, b) => a.names[0].localeCompare(b.names[0]));
	const own: LicensedPart = {
		names: ['Memo'],
		license: packageInfo.license,
		url: 'https://github.com/dominikcz/memo',
		text: `${read('APP-STORE-EXCEPTION.md')}\n\n\n${read('LICENSE')}`
	};
	const native = ANDROID.map(({ file, ...part }) => ({ ...part, text: read(`licenses/${file}`) }));
	return [own, ...merge(packages), ...(android ? native : [])];
}

export const licenses = ({ android }: { android: boolean }): Plugin => ({
	name: 'licenses',
	resolveId: (id) => (id === MODULE ? `\0${MODULE}` : undefined),
	load(id) {
		if (id !== `\0${MODULE}`) return;
		// In development nothing is bundled, so there is only Memo itself.
		const parts =
			this.environment.mode === 'dev' ? JSON.stringify(partsOf([], android)) : PLACEHOLDER;
		return `export default ${JSON.stringify(parts)};`;
	},
	// Before the names of the files are made from their content.
	renderChunk(code, _chunk, _options, { chunks }) {
		if (!code.includes(PLACEHOLDER)) return null;
		const modules = Object.values(chunks).flatMap((chunk) => chunk.moduleIds);
		const parts = partsOf(modules, android);
		if (this.environment.name === 'client') {
			const silent = parts.filter((part) => !part.text).flatMap((part) => part.names);
			this.info(`${parts.length} licenses`);
			if (silent.length) this.warn(`No license file in: ${silent.join(', ')}`);
		}
		const quoted = new RegExp(`(["'\`])${PLACEHOLDER}\\1`);
		return { code: code.replace(quoted, () => JSON.stringify(JSON.stringify(parts))), map: null };
	}
});
