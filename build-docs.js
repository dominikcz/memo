/**
 * Builds the documentation into the folder of the app's build, after the app: its build
 * empties that folder first.
 */
import { execSync } from 'node:child_process';
import { rename, rm } from 'node:fs/promises';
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
await rename(`${out}/index.html`, `${out}/200.html`);
await writeServerRules(out, { base, fallback: '200.html', files: 'assets', inside: true });
