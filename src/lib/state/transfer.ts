/** Share, export and backup as the screens offer them, with the outcome reported. */
import { formatDate } from '../domain/date-format.ts';
import type { Note } from '../domain/note.ts';
import { shareHtml, shareText } from '../markdown/html.ts';
import { m } from '../paraglide/messages.js';
import { platform } from '../platform/registry.ts';
import { lockBackup, packBackup, packExport, shareContent } from '../storage/outgoing.ts';
import { markKeyCardUsed } from './key-cards.ts';
import { notices } from './notices.svelte.ts';
import { progress, type Plan } from './progress.svelte.ts';
import { backupSettings, dateStyle, settings, updateSettings } from './settings.svelte.ts';

function reportMissing(missing: string[]) {
	if (missing.length) notices.error(m['share.left_out']({ names: missing.join(', ') }));
}

async function save(files: File[], onprogress?: (done: number) => void) {
	const { transfer, texts } = platform();
	await transfer.save(files, onprogress);
	if (texts.filesSaved) notices.info(texts.filesSaved());
}

async function saveFiles(files: File[]) {
	try {
		await save(files);
	} catch (error) {
		notices.error(m['errors.save_files'](), error);
	}
}

/** What stayed behind is offered as files, to be attached by hand. */
function offerFiles(done: 'text_copied' | 'text_shared' | 'formatted_copied', files: File[]) {
	const count = files.length;
	notices.offer('share', m[`share.${done}_attach`]({ count }), {
		accept: {
			label: m['share.download_files']({ count }),
			onClick: () => void saveFiles(files)
		}
	});
}

export async function share(notes: readonly Note[]) {
	try {
		const { missing, ...content } = await shareContent(notes, platform().media);
		const { result, unsent } = await platform().transfer.share(content);
		if (result === 'cancelled') return;
		if (unsent.length) offerFiles(result === 'copied' ? 'text_copied' : 'text_shared', unsent);
		else if (result === 'copied') notices.info(m['share.text_copied']());
		reportMissing(missing);
	} catch (error) {
		notices.error(m['errors.share'](), error);
	}
}

/** A date for someone who reads it later, when “tomorrow” would mean another day. */
function formatDue(due: Date) {
	const style = dateStyle();
	const format = style.format === 'relative' ? 'system' : style.format;
	return formatDate(due, { ...style, format }, { withTime: true });
}

export async function copyFormatted(notes: readonly Note[]) {
	try {
		const { files, missing } = await shareContent(notes, platform().media);
		await platform().transfer.copy({
			html: shareHtml(notes, formatDue),
			text: shareText(notes, formatDue)
		});
		if (files.length) offerFiles('formatted_copied', files);
		else notices.info(m['share.formatted_copied']());
		reportMissing(missing);
	} catch (error) {
		notices.error(m['errors.copy'](), error);
	}
}

export async function exportToFiles(notes: readonly Note[]) {
	try {
		const { file, missing } = await packExport(notes, platform().media, settings.colors);
		await save([file]);
		reportMissing(missing);
	} catch (error) {
		notices.error(m['errors.export'](), error);
	}
}

/**
 * Puts everything but the trash in one file, the archive included, and hands it to `pass`, which
 * tells whether the file got out. `extra` are the stages `pass` adds before saving the file.
 */
async function makeBackup(pass: (backup: File) => Promise<boolean>, extra: Plan = []) {
	try {
		// The weights are how long the stages took on a phone, for the same amount of data.
		progress.start([
			['reading_attachments', 1],
			['packing', 0.25],
			...extra,
			['saving', platform().transfer.writingCost]
		]);
		const { notes, errors } = await platform().notes.list();
		const { file, missing } = await packBackup(
			notes.filter((note) => note.deletedAt === null),
			platform().media,
			settings.colors,
			backupSettings(),
			(stage, done) => progress.show(stage === 'reading' ? 'reading_attachments' : 'packing', done)
		);
		const passed = await pass(file);
		if (errors.length) notices.error(m['share.damaged_left_out']({ count: errors.length }));
		reportMissing(missing);
		if (passed) updateSettings({ lastBackup: Date.now() });
	} catch (error) {
		notices.error(m['errors.back_up'](), error);
	} finally {
		progress.hide();
	}
}

async function saveBackup(file: File) {
	progress.show('saving');
	await save([file], (done) => progress.show('saving', done));
}

export const backUp = () =>
	makeBackup(async (file) => {
		await saveBackup(file);
		return true;
	});

/** Shares a backup that is ready; tells whether it got out. */
async function shareBackup(file: File, code: string): Promise<boolean> {
	try {
		const content = { title: file.name, text: '', files: [file] };
		progress.show('saving');
		const { result } = await platform().transfer.share(content, (done) => {
			// The share sheet has the screen from then on.
			if (done < 1) progress.show('saving', done);
			else progress.hide();
		});
		if (result === 'shared') markKeyCardUsed(code);
		return result === 'shared';
	} catch (error) {
		if (!(error instanceof DOMException) || error.name !== 'NotAllowedError') throw error;
	} finally {
		progress.hide();
	}
	// Making a large backup took longer than a browser remembers the click, so it wants another.
	const again = async () => {
		try {
			progress.start([['saving', 1]]);
			if (await shareBackup(file, code)) updateSettings({ lastBackup: Date.now() });
		} catch (error) {
			notices.error(m['errors.share'](), error);
		}
	};
	notices.offer('share-backup', m['share.backup_ready'](), {
		accept: { label: m['settings.encrypted.share'](), onClick: () => void again() }
	});
	return false;
}

/** The same backup, which only the key card with this code opens. */
export const backUpEncrypted = (code: string, way: 'save' | 'share') =>
	makeBackup(
		async (backup) => {
			progress.show('encrypting');
			const file = await lockBackup(backup, code, (done) => progress.show('encrypting', done));
			if (way === 'share') return shareBackup(file, code);
			await saveBackup(file);
			markKeyCardUsed(code);
			return true;
		},
		[['encrypting', 0.15]]
	);
