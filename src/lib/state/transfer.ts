/** Share, export and backup as the screens offer them, with the outcome reported. */
import type { Note } from '../domain/note.ts';
import { platform } from '../platform/registry.ts';
import { notices } from './notices.svelte.ts';
import { backupSettings, updateSettings } from './settings.svelte.ts';

function reportMissing(missing: string[]) {
	if (missing.length) notices.error(`Left out unreadable attachments: ${missing.join(', ')}`);
}

/** What stayed behind is offered as files, to be attached by hand. */
function offerFiles(done: string, files: File[]) {
	const one = files.length === 1;
	notices.offer(
		'share',
		`${done}. Attach the ${one ? 'file' : `${files.length} files`} to your message yourself.`,
		{
			label: one ? 'Download file' : 'Download files',
			onClick: () => platform().transfer.saveFiles(files)
		}
	);
}

export async function share(notes: readonly Note[]) {
	try {
		const { result, missing, unsent } = await platform().transfer.share(notes);
		if (result === 'cancelled') return;
		if (unsent.length) offerFiles(result === 'copied' ? 'Text copied' : 'Text shared', unsent);
		else if (result === 'copied')
			notices.info('The text has been copied to the clipboard as Markdown');
		reportMissing(missing);
	} catch (error) {
		notices.error('Failed to share', error);
	}
}

export async function copyFormatted(notes: readonly Note[]) {
	try {
		const { missing, unsent } = await platform().transfer.copyFormatted(notes);
		if (unsent.length) offerFiles('Formatted text copied', unsent);
		else notices.info('The formatted text has been copied to the clipboard');
		reportMissing(missing);
	} catch (error) {
		notices.error('Failed to copy', error);
	}
}

export async function exportToFiles(notes: readonly Note[]) {
	try {
		reportMissing((await platform().transfer.export(notes)).missing);
	} catch (error) {
		notices.error('Failed to export', error);
	}
}

/** Saves everything but the trash in one file, the archive included. */
export async function backUp() {
	try {
		const { notes, errors } = await platform().notes.list();
		const { missing } = await platform().transfer.backUp(
			notes.filter((note) => note.deletedAt === null),
			backupSettings()
		);
		if (errors.length) notices.error(`Damaged notes left out of the backup: ${errors.length}`);
		reportMissing(missing);
		updateSettings({ lastBackup: Date.now() });
	} catch (error) {
		notices.error('Failed to back up', error);
	}
}
