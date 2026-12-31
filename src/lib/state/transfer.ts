/** Share, export and backup as the screens offer them, with the outcome reported. */
import type { Note } from '../domain/note.ts';
import { noteTransfer } from '../platform/transfer.ts';
import { noteStore } from '../platform/web.ts';
import { notices } from './notices.svelte.ts';
import { backupSettings, updateSettings } from './settings.svelte.ts';

function reportMissing(missing: string[]) {
	if (missing.length) notices.error(`Left out unreadable attachments: ${missing.join(', ')}`);
}

export async function share(notes: readonly Note[]) {
	try {
		const { result, missing, unsent } = await noteTransfer.share(notes);
		if (result === 'cancelled') return;
		if (result === 'copied') notices.info('Copied to the clipboard as Markdown');
		if (unsent) {
			notices.error(`Only the text was passed on, without attachments (${unsent}). Use Export.`);
		}
		reportMissing(missing);
	} catch (error) {
		notices.error('Failed to share', error);
	}
}

export async function exportToFiles(notes: readonly Note[]) {
	try {
		reportMissing((await noteTransfer.export(notes)).missing);
	} catch (error) {
		notices.error('Failed to export', error);
	}
}

/** Saves everything but the trash in one file, the archive included. */
export async function backUp() {
	try {
		const { notes, errors } = await noteStore.list();
		const { missing } = await noteTransfer.backUp(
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
