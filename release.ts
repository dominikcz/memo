import { execFileSync, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createInterface } from 'node:readline/promises';
import { setTimeout as sleep } from 'node:timers/promises';
import packageInfo from './package.json' with { type: 'json' };
import { checkSigning, readFingerprint, signApk } from './sign-apk.js';

/**
 * Releases the version in `package.json`: `npm run release` pushes its tag, waits for GitHub to
 * build the app (`.github/workflows/release.yml`), signs it here and adds it to the draft of the
 * release. Publishing is left to the author. Run again, it goes on with a release it has begun.
 */
const WORKFLOW = 'release.yml';
/** Fingerprint of the key all releases are signed with; an app signed with another is no update. */
const KEY_FILE = 'release-key.sha256';
const { version } = packageInfo;
const tag = `v${version}`;
const ref = `refs/tags/${tag}`;

interface Release {
	isDraft: boolean;
	url: string;
}

function read(command: string, ...args: string[]) {
	return execFileSync(command, args, {
		encoding: 'utf8',
		stdio: ['ignore', 'pipe', 'pipe']
	}).trimEnd();
}

function run(command: string, ...args: string[]) {
	const { status, error } = spawnSync(command, args, { stdio: 'inherit' });
	if (error) throw error;
	return status === 0;
}

function checkTools() {
	try {
		read('gh', 'auth', 'status', '--active');
	} catch (error) {
		throw new Error(
			(error as NodeJS.ErrnoException).code === 'ENOENT'
				? 'GitHub CLI was not found. Install it, then open a new terminal.'
				: 'GitHub CLI is not logged in. Run: gh auth login',
			{ cause: error }
		);
	}
	checkSigning();
}

/** The commit the tag points to on GitHub. */
function findPushedTag() {
	// The second address is there only for a tag with a message, and comes last.
	const lines = read('git', 'ls-remote', 'origin', ref, `${ref}^{}`);
	return lines ? lines.split('\n').at(-1)?.split('\t')[0] : undefined;
}

function findRelease() {
	try {
		return JSON.parse(read('gh', 'release', 'view', tag, '--json', 'isDraft,url')) as Release;
	} catch (error) {
		const { stderr } = error as { stderr?: string };
		if (stderr?.includes('release not found')) return undefined;
		throw error;
	}
}

/** Returns the commit of the new tag. */
async function pushTag() {
	if (read('git', 'status', '--porcelain')) throw new Error('Commit your changes first.');
	read('git', 'fetch', '--quiet', 'origin', 'main');
	const commit = read('git', 'rev-parse', 'HEAD');
	if (commit !== read('git', 'rev-parse', 'origin/main'))
		throw new Error('This is not the commit at the end of main on GitHub. Push or pull first.');

	const local = read('git', 'tag', '--list', tag);
	if (local && read('git', 'rev-parse', `${tag}^{commit}`) !== commit)
		throw new Error(`The tag ${tag} is on another commit. Remove it with: git tag -d ${tag}`);

	const previous = read('git', 'tag', '--list', 'v*', '--merged', 'HEAD', '--sort=-v:refname')
		.split('\n')
		.find((name) => name && name !== tag);
	console.log(`\nChanges since ${previous ?? 'the beginning'}:`);
	console.log(read('git', 'log', '--format=  %h %s', previous ? `${previous}..HEAD` : '-20'));

	const terminal = createInterface({ input: process.stdin, output: process.stdout });
	const answer = await terminal.question(`\nRelease them as ${tag}? [y/N] `);
	terminal.close();
	if (!/^y(es)?$/i.test(answer.trim())) throw new Error('Nothing was released.');

	if (!local) read('git', 'tag', tag);
	if (!run('git', 'push', 'origin', ref)) throw new Error('The tag could not be pushed.');
	return commit;
}

async function waitForBuild(commit: string) {
	// A run shows up a few seconds after the push.
	for (let attempt = 0; attempt < 20; attempt++) {
		const [build] = JSON.parse(
			read(
				'gh',
				...['run', 'list', '--workflow', WORKFLOW, '--event', 'push', '--branch', tag],
				...['--commit', commit, '--limit', '1', '--json', 'databaseId,url']
			)
		) as { databaseId: number; url: string }[];
		if (build) {
			const id = String(build.databaseId);
			if (!run('gh', 'run', 'watch', id, '--exit-status', '--compact', '--interval', '10'))
				throw new Error(`The build did not succeed: ${build.url}`);
			return id;
		}
		await sleep(3000);
	}
	throw new Error(`GitHub has not started building ${tag}. Try again in a while.`);
}

function download(build: string, folder: string) {
	const name = `memo-${version}-unsigned.apk`;
	const { artifacts } = JSON.parse(
		read('gh', 'api', `repos/{owner}/{repo}/actions/runs/${build}/artifacts`)
	) as {
		artifacts: { id: number; name: string; digest: string }[];
	};
	const artifact = artifacts.find((one) => one.name === name);
	if (!artifact) throw new Error(`The build has no file ${name}.`);

	// Not `gh run download`, which unpacks the app, because it is a ZIP file too.
	const data = execFileSync(
		'gh',
		['api', `repos/{owner}/{repo}/actions/artifacts/${artifact.id}/zip`],
		{ maxBuffer: 200 * 1024 * 1024 }
	);
	const digest = `sha256:${createHash('sha256').update(data).digest('hex')}`;
	if (digest !== artifact.digest) throw new Error(`${name} was damaged on the way. Try again.`);

	const path = join(folder, name);
	writeFileSync(path, data);
	return path;
}

function readExpectedKey() {
	const text = existsSync(KEY_FILE) ? readFileSync(KEY_FILE, 'utf8') : '';
	// `keytool` writes it in capitals, with colons.
	const fingerprint = text.replace(/[:\s]/g, '').toLowerCase();
	if (!/^[0-9a-f]{64}$/.test(fingerprint))
		throw new Error(`Put the SHA-256 fingerprint of the key into ${KEY_FILE}.`);
	return fingerprint;
}

async function release() {
	checkTools();
	const expected = readExpectedKey();
	const pushed = findPushedTag();
	const existing = pushed ? findRelease() : undefined;
	if (existing && !existing.isDraft)
		throw new Error(
			`${tag} is already published. Raise the version with: npm version patch --no-git-tag-version`
		);
	if (pushed) console.log(`Going on with ${tag}, made from ${pushed.slice(0, 7)}.`);

	const build = await waitForBuild(pushed ?? (await pushTag()));
	const draft = findRelease();
	if (!draft) throw new Error(`There is no draft of ${tag} on GitHub.`);

	const folder = mkdtempSync(join(tmpdir(), 'memo-release-'));
	try {
		const signed = signApk(download(build, folder));
		const fingerprint = readFingerprint(signed);
		if (fingerprint !== expected)
			throw new Error(
				`This is not the key of Memo, so nothing was uploaded.\n  expected ${expected}\n  used     ${fingerprint}`
			);
		if (!run('gh', 'release', 'upload', tag, signed, '--clobber'))
			throw new Error('The app could not be uploaded.');
	} finally {
		rmSync(folder, { recursive: true, force: true });
	}

	console.log(`\nThe app is signed and waits in the draft:\n${draft.url}`);
	console.log('Describe the changes there and publish it.');
	run('gh', 'release', 'view', tag, '--web');
}

try {
	await release();
} catch (error) {
	const { message, stderr } = error as Error & { stderr?: string | Buffer };
	console.error(`\n${stderr?.toString().trim() || message}`);
	process.exitCode = 1;
}
