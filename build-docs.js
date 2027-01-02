/**
 * Builds the documentation into the folder of the app's build, after the app: its build
 * empties that folder first.
 */
import { execSync } from 'node:child_process';
import { copyFile, readdir, rename, rm } from 'node:fs/promises';
import { resolve } from 'node:path';
import { BASE_PATH, DOCS_DIR } from './base-path.js';
import { writeServerRules } from './server-rules.ts';

const base = `${BASE_PATH}/${DOCS_DIR}`;
const out = resolve('build', DOCS_DIR);

/** Runs in the folder of the documentation, a package of its own. */
const run = (/** @type {string} */ command) =>
	execSync(command, {
		cwd: DOCS_DIR,
		stdio: 'inherit',
		env: { ...process.env, DOCS_BASE: `${base}/`, GREG_OUT_DIR: out }
	});

await rm(out, { recursive: true, force: true });
run('npm install --no-audit --no-fund');
run('npm run build');
const page = `${out}/200.html`;
await rename(`${out}/index.html`, page);
// GitHub Pages cannot send an unknown address to this page, so there each page of the
// documentation, which has a Markdown file, needs a copy at its own address.
if (process.env.SPA_FALLBACK === '404.html') {
	for (const source of await readdir(out, { recursive: true })) {
		if (source.endsWith('.md'))
			await copyFile(page, resolve(out, source.replace(/\.md$/, '.html')));
	}
}
await writeServerRules(out, { base, fallback: '200.html', files: 'assets', inside: true });
