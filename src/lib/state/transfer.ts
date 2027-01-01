/** Share, export and backup as the screens offer them, with the outcome reported. */
import { formatDate } from '../domain/date-format.ts';
import type { Note } from '../domain/note.ts';
import { shareHtml, shareText } from '../markdown/html.ts';
import { m } from '../paraglide/messages.js';
import { platform } from '../platform/registry.ts';
import { packBackup, packExport, shareContent } from '../storage/outgoing.ts';
import { notices } from './notices.svelte.ts';
import { backupSettings, dateStyle, settings, updateSettings } from './settings.svelte.ts';

function reportMissing(missing: string[]) {
	if (missing.length) notices.error(m['share.left_out']({ names: missing.join(', ') }));
}

async function save(files: File[]) {
	const { transfer, texts } = platform();
	await transfer.save(files);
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

/** Saves everything but the trash in one file, the archive included. */
export async function backUp() {
	try {
		const { notes, errors } = await platform().notes.list();
		const { file, missing } = await packBackup(
			notes.filter((note) => note.deletedAt === null),
			platform().media,
			settings.colors,
			backupSettings()
		);
		await save([file]);
		if (errors.length) notices.error(m['share.damaged_left_out']({ count: errors.length }));
		reportMissing(missing);
		updateSettings({ lastBackup: Date.now() });
	} catch (error) {
		notices.error(m['errors.back_up'](), error);
	}
}
