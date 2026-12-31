/** Importing files chosen by the user, with the outcome reported. */
import { normalizeLabels, type Note, type NoteType } from '../domain/note.ts';
import { mergePalettes } from '../domain/palette.ts';
import { platform } from '../platform/registry.ts';
import { applyImport, readImport, type ImportFile } from '../storage/import.ts';
import { expiredNotes } from '../storage/note-actions.ts';
import { dialogs } from './dialogs.svelte.ts';
import { noteList } from './note-list.svelte.ts';
import { notices } from './notices.svelte.ts';
import { parseSettings, settings, updateSettings, type Settings } from './settings.svelte.ts';

/** A file whose kind the user has to choose. */
export interface Question {
	source: string;
	title: string;
}

const counted = (n: number) => (n === 1 ? '1 note' : `${n} notes`);

/**
 * What the settings become when those of a backup are restored. Nothing here gets lost: labels
 * and the colors of notes stay, and so do the trash settings when the restored ones would delete
 * notes at once.
 */
function restoredSettings(stored: Partial<Settings>, notes: readonly Note[]) {
	const restored = parseSettings(stored, settings);
	const keptTrash =
		restored.useTrash &&
		restored.trashDays !== null &&
		expiredNotes(notes, restored.trashDays).length > 0;
	const change: Settings = {
		...restored,
		colors: mergePalettes(
			settings.colors,
			restored.colors,
			new Set(notes.map((note) => note.color))
		),
		labels: normalizeLabels([...restored.labels, ...settings.labels]),
		useTrash: keptTrash ? settings.useTrash : restored.useTrash,
		trashDays: keptTrash ? settings.trashDays : restored.trashDays,
		// These belong to the device, whatever the file says.
		onboarded: settings.onboarded,
		speechConsent: settings.speechConsent,
		lastBackup: settings.lastBackup
	};
	return { change, keptTrash };
}

/** `ask` returns a kind for every question, or `null` to import nothing. */
export async function importFiles(
	files: readonly File[],
	ask: (questions: Question[]) => Promise<NoteType[] | null>
) {
	try {
		const read: ImportFile[] = await Promise.all(
			files.map(async (file) => ({
				name: file.name,
				type: file.type,
				data: new Uint8Array(await file.arrayBuffer())
			}))
		);
		const plan = readImport(read);
		const questions = plan.notes.filter((note) => note.type === null);
		const types = questions.length ? await ask(questions) : [];
		if (!types) return;
		const wanted =
			!!plan.settings &&
			(await dialogs.ask({
				title: 'Restore the settings too?',
				message: 'The backup has your settings. The notes are imported either way.',
				confirm: 'Restore settings',
				cancel: 'Notes only'
			}));
		// Worked out before the notes are stored, so that they get the colors of the backup.
		const restoring = wanted
			? restoredSettings(plan.settings!, (await platform().notes.list()).notes)
			: null;
		const colors = restoring?.change.colors ?? settings.colors;
		const { added, skipped, restored, palette } = await applyImport(
			plan,
			types,
			platform().notes,
			platform().attachments,
			colors
		);
		if (restoring) updateSettings({ ...restoring.change, colors: palette });
		else if (palette.length !== colors.length) updateSettings({ colors: palette });
		const summary = [
			added && `Imported ${counted(added)}`,
			restored && `Restored ${counted(restored)} from the trash`,
			skipped && `Skipped ${counted(skipped)} already here`,
			restoring && 'Restored the settings',
			restoring?.keptTrash &&
				'The trash settings stay: the ones in the backup would delete notes now'
		].filter(Boolean);
		if (summary.length) notices.info(summary.join('. '));
		else if (!plan.problems.length) notices.info('There was nothing to import');
		if (plan.problems.length) notices.error(`Not imported: ${plan.problems.join(', ')}`);
	} catch (error) {
		notices.error('Failed to import', error);
	}
	await noteList.refresh();
}
