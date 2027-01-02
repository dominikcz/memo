import { spawnSync } from 'node:child_process';
import { existsSync, readdirSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';

/**
 * Signs the app built by `.github/workflows/release.yml`. `npm run release` does it on its own;
 * `npm run sign:app -- path/to/memo-1.2.3-unsigned.apk` signs any file, such as one for tests.
 * The password is asked for by `apksigner` itself. The key is the same for all apps of the author.
 */
const SUFFIX = '-unsigned.apk';
const keystore = process.env.ANDROID_KEYSTORE || join(homedir(), '.android', 'release.p12');

function findSigner() {
	const sdk = process.env.ANDROID_HOME;
	if (!sdk) throw new Error('ANDROID_HOME is not set.');
	const tools = join(sdk, 'build-tools');
	const newest = existsSync(tools)
		? readdirSync(tools)
				.sort((a, b) => a.localeCompare(b, 'en', { numeric: true }))
				.at(-1)
		: undefined;
	if (!newest) throw new Error(`No build tools found in ${tools}.`);
	return join(tools, newest, 'lib', 'apksigner.jar');
}

/** Throws when something needed for signing is missing. */
export function checkSigning() {
	findSigner();
	if (!existsSync(keystore)) throw new Error(`There is no key in ${keystore}.`);
}

/** @param {'inherit' | 'pipe'} output @param {string[]} args */
function apksigner(output, ...args) {
	const java = process.env.JAVA_HOME ? join(process.env.JAVA_HOME, 'bin', 'java') : 'java';
	const { status, error, stdout } = spawnSync(java, ['-jar', findSigner(), ...args], {
		stdio: ['inherit', output, 'inherit'],
		encoding: 'utf8'
	});
	if (error) throw error;
	if (status !== 0)
		throw new Error(`apksigner ${args[0]} failed, see above. Was the password right?`);
	return stdout;
}

/**
 * The SHA-256 fingerprint of the key an app is signed with. Fails when the signature is not valid.
 * @param {string} apk
 */
export function readFingerprint(apk) {
	const certificates = apksigner('pipe', 'verify', '--print-certs', apk);
	const fingerprint = /certificate SHA-256 digest: ([0-9a-f]{64})/.exec(certificates)?.[1];
	if (!fingerprint) throw new Error(`No signature found in ${apk}.`);
	return fingerprint;
}

/**
 * @param {string | undefined} input path of the unsigned app
 * @returns the path of the signed one, next to it
 */
export function signApk(input) {
	if (!input?.endsWith(SUFFIX)) throw new Error(`Give the path of a file ending with ${SUFFIX}.`);
	if (!existsSync(input)) throw new Error(`There is no file ${input}.`);
	checkSigning();

	const output = input.slice(0, -SUFFIX.length) + '.apk';
	// The signature must leave the rest of the file as it is, so that F-Droid can carry it over to
	// the app it builds itself. So nothing is aligned again, and the old signature (v1), which adds
	// files and is needed only before Android 7, is left out.
	apksigner(
		'inherit',
		...['sign', '--ks', keystore, '--alignment-preserved', 'true'],
		...['--v1-signing-enabled', 'false', '--v4-signing-enabled', 'false'],
		...['--out', output, input]
	);
	return output;
}

if (import.meta.main) {
	try {
		const signed = signApk(process.argv[2]);
		console.log(`\nSigned: ${signed}\nKey (SHA-256): ${readFingerprint(signed)}`);
	} catch (error) {
		console.error(/** @type {Error} */ (error).message);
		process.exitCode = 1;
	}
}
