/** Importing files chosen by the user, with the outcome reported. */
import { normalizeLabels, type Note, type NoteType } from '../domain/note.ts';
import { mergePalettes } from '../domain/palette.ts';
import { m } from '../paraglide/messages.js';
import { platform } from '../platform/registry.ts';
import {
	decryptBackup,
	EncryptedBackupError,
	isEncrypted,
	neededCard,
	opensBackup
} from '../storage/encryption.ts';
import { applyImport, readImport, type ImportFile } from '../storage/import.ts';
import { expiredNotes } from '../storage/note-actions.ts';
import { dialogs } from './dialogs.svelte.ts';
import { noteList } from './note-list.svelte.ts';
import { notices } from './notices.svelte.ts';
import { progress } from './progress.svelte.ts';
import { parseSettings, settings, updateSettings, type Settings } from './settings.svelte.ts';

/** A file whose kind the user has to choose. */
export interface Question {
	source: string;
	title: string;
}

/**
 * What the settings become when those of a backup are restored. Nothing here gets lost: labels
 * and the colors of notes stay, and so do the trash settings when the restored ones would delete
 * notes at once. A device without a key card takes over the one that opened the backup.
 */
function restoredSettings(
	stored: Partial<Settings>,
	notes: readonly Note[],
	usedKey: string | null
) {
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
		lastBackup: settings.lastBackup,
		keyCards:
			settings.keyCards.length || !usedKey ? settings.keyCards : [{ code: usedKey, used: true }]
	};
	return { change, keptTrash };
}

/** What only the user can tell; `null` for an answer means to import nothing. */
export interface Asking {
	/** A kind for every question. */
	types: (questions: Question[]) => Promise<NoteType[] | null>;
	/** The code of the key card that opens the file. */
	key: (locked: LockedFile) => Promise<string | null>;
}

export interface LockedFile {
	name: string;
	/** The number of the card it needs. */
	card: string;
	opens: (code: string) => Promise<boolean>;
}

interface Opened {
	files: ImportFile[];
	problems: string[];
	/** The code of the key card that opened a backup. */
	key: string | null;
}

/** Encrypted backups are replaced with what is in them; `null` when the user has no key card. */
async function openEncrypted(
	files: readonly ImportFile[],
	askKey: Asking['key']
): Promise<Opened | null> {
	const opened: Opened = { files: [], problems: [], key: null };
	const codes = settings.keyCards.map(({ code }) => code);
	for (const file of files) {
		if (!isEncrypted(file.data)) {
			opened.files.push(file);
			continue;
		}
		try {
			const card = neededCard(file.data);
			const opens = (code: string) => opensBackup(file.data, code);
			let key: string | null = null;
			for (const code of codes) if (!key && (await opens(code))) key = code;
			if (!key) {
				progress.hide();
				key = await askKey({ name: file.name, card, opens });
			}
			if (!key) return null;
			codes.push(key);
			progress.show('decrypting');
			const data = await decryptBackup(file.data, key, (done) => progress.show('decrypting', done));
			opened.files.push({ name: `${file.name}.zip`, type: 'application/zip', data });
			opened.key = key;
		} catch (error) {
			if (!(error instanceof EncryptedBackupError)) throw error;
			console.error('Failed to open an encrypted backup', error);
			opened.problems.push(`${file.name} (${m[`import.${error.reason}_backup`]()})`);
		}
	}
	return opened;
}

export async function importFiles(files: readonly File[], ask: Asking) {
	try {
		progress.start([
			['reading_files', 0.3],
			['decrypting', 0.2],
			['unpacking', 0.3],
			['saving_attachments', Math.max(0.5, platform().transfer.writingCost)],
			['importing', 0.1]
		]);
		const read: ImportFile[] = await Promise.all(
			files.map(async (file) => ({
				name: file.name,
				type: file.type,
				data: new Uint8Array(await file.arrayBuffer())
			}))
		);
		const opened = await openEncrypted(read, ask.key);
		if (!opened) return;
		progress.show('unpacking');
		// Unpacking holds the page up, so what was just reported has to be shown first.
		await new Promise((resolve) => setTimeout(resolve, 30));
		const plan = readImport(opened.files);
		plan.problems.unshift(...opened.problems);
		progress.hide();
		const questions = plan.notes.filter((note) => note.type === null);
		const types = questions.length ? await ask.types(questions) : [];
		if (!types) return;
		const wanted =
			!!plan.settings &&
			(await dialogs.ask({
				title: m['import.ask_settings'](),
				message: m['import.ask_settings_hint'](),
				confirm: m['import.restore_settings'](),
				cancel: m['import.notes_only']()
			}));
		// Worked out before the notes are stored, so that they get the colors of the backup.
		const restoring = wanted
			? restoredSettings(plan.settings!, (await platform().notes.list()).notes, opened.key)
			: null;
		const colors = restoring?.change.colors ?? settings.colors;
		progress.show(plan.media.size ? 'saving_attachments' : 'importing');
		const { added, skipped, restored, palette } = await applyImport(
			plan,
			types,
			platform().notes,
			platform().attachments,
			colors,
			(done) => (done < 1 ? progress.show('saving_attachments', done) : progress.show('importing'))
		);
		if (restoring) updateSettings({ ...restoring.change, colors: palette });
		else if (palette.length !== colors.length) updateSettings({ colors: palette });
		const summary = [
			added && m['import.imported']({ count: added }),
			restored && m['import.restored']({ count: restored }),
			skipped && m['import.skipped']({ count: skipped }),
			restoring && m['import.settings_restored'](),
			restoring?.keptTrash && m['import.trash_settings_kept']()
		].filter(Boolean);
		if (summary.length) notices.info(summary.join('. '));
		else if (!plan.problems.length) notices.info(m['import.nothing']());
		if (plan.problems.length)
			notices.error(m['import.problems']({ files: plan.problems.join(', ') }));
	} catch (error) {
		notices.error(m['errors.import'](), error);
	} finally {
		progress.hide();
	}
	await noteList.refresh();
}
