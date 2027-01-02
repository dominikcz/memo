import { spawnSync } from 'node:child_process';
import { existsSync, readdirSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';

/**
 * Signs the app built by `.github/workflows/release.yml`:
 * `npm run sign:app -- path/to/memo-1.2.3-unsigned.apk` puts `memo-1.2.3.apk` next to it.
 * The password is asked for by `apksigner` itself. The key is the same for all apps of the author.
 */
const SUFFIX = '-unsigned.apk';
const keystore = process.env.ANDROID_KEYSTORE || join(homedir(), '.android', 'release.p12');

/** @param {string} message @returns {never} */
function fail(message) {
	console.error(message);
	process.exit(1);
}

function findSigner() {
	const sdk = process.env.ANDROID_HOME;
	if (!sdk) fail('ANDROID_HOME is not set.');
	const tools = join(sdk, 'build-tools');
	const newest = existsSync(tools)
		? readdirSync(tools)
				.sort((a, b) => a.localeCompare(b, 'en', { numeric: true }))
				.at(-1)
		: undefined;
	if (!newest) fail(`No build tools found in ${tools}.`);
	return join(tools, newest, 'lib', 'apksigner.jar');
}

const input = process.argv[2];
if (!input?.endsWith(SUFFIX)) fail(`Give the path of a file ending with ${SUFFIX}.`);
if (!existsSync(input)) fail(`There is no file ${input}.`);
if (!existsSync(keystore)) fail(`There is no key in ${keystore}.`);

const output = input.slice(0, -SUFFIX.length) + '.apk';
const java = process.env.JAVA_HOME ? join(process.env.JAVA_HOME, 'bin', 'java') : 'java';
const signer = findSigner();

/** @param {string[]} args */
function apksigner(...args) {
	const { status, error } = spawnSync(java, ['-jar', signer, ...args], { stdio: 'inherit' });
	if (error) fail(error.message);
	if (status !== 0) process.exit(status ?? 1);
}

// The signature must leave the rest of the file as it is, so that F-Droid can carry it over to the
// app it builds itself. So nothing is aligned again, and the old signature (v1), which adds files
// and is needed only before Android 7, is left out.
apksigner(
	'sign',
	'--ks',
	keystore,
	'--alignment-preserved',
	'true',
	'--v1-signing-enabled',
	'false',
	'--v4-signing-enabled',
	'false',
	'--out',
	output,
	input
);
apksigner('verify', '--print-certs', output);
console.log(`\nSigned: ${output}`);
