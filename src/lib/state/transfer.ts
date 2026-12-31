/** Share, export and backup as the screens offer them, with the outcome reported. */
import { formatDate } from '../domain/date-format.ts';
import type { Note } from '../domain/note.ts';
import { shareHtml, shareText } from '../markdown/html.ts';
import { platform } from '../platform/registry.ts';
import { packBackup, packExport, shareContent } from '../storage/outgoing.ts';
import { notices } from './notices.svelte.ts';
import { backupSettings, dateStyle, settings, updateSettings } from './settings.svelte.ts';

function reportMissing(missing: string[]) {
	if (missing.length) notices.error(`Left out unreadable attachments: ${missing.join(', ')}`);
}

async function saveFiles(files: File[]) {
	try {
		await platform().transfer.save(files);
	} catch (error) {
		notices.error('Failed to save the files', error);
	}
}

/** What stayed behind is offered as files, to be attached by hand. */
function offerFiles(done: string, files: File[]) {
	const one = files.length === 1;
	notices.offer(
		'share',
		`${done}. Attach the ${one ? 'file' : `${files.length} files`} to your message yourself.`,
		{
			label: one ? 'Download file' : 'Download files',
			onClick: () => void saveFiles(files)
		}
	);
}

export async function share(notes: readonly Note[]) {
	try {
		const { missing, ...content } = await shareContent(notes, platform().media);
		const { result, unsent } = await platform().transfer.share(content);
		if (result === 'cancelled') return;
		if (unsent.length) offerFiles(result === 'copied' ? 'Text copied' : 'Text shared', unsent);
		else if (result === 'copied')
			notices.info('The text has been copied to the clipboard as Markdown');
		reportMissing(missing);
	} catch (error) {
		notices.error('Failed to share', error);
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
		if (files.length) offerFiles('Formatted text copied', files);
		else notices.info('The formatted text has been copied to the clipboard');
		reportMissing(missing);
	} catch (error) {
		notices.error('Failed to copy', error);
	}
}

export async function exportToFiles(notes: readonly Note[]) {
	try {
		const { file, missing } = await packExport(notes, platform().media, settings.colors);
		await platform().transfer.save([file]);
		reportMissing(missing);
	} catch (error) {
		notices.error('Failed to export', error);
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
		await platform().transfer.save([file]);
		if (errors.length) notices.error(`Damaged notes left out of the backup: ${errors.length}`);
		reportMissing(missing);
		updateSettings({ lastBackup: Date.now() });
	} catch (error) {
		notices.error('Failed to back up', error);
	}
}
