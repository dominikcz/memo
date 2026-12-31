/** Removes what has been in the trash longer than the settings allow. */
import { m } from '../paraglide/messages.js';
import { platform } from '../platform/registry.ts';
import { purgeTrash } from '../storage/note-actions.ts';
import { noteList } from './note-list.svelte.ts';
import { notices } from './notices.svelte.ts';
import { settings } from './settings.svelte.ts';

export async function purgeExpired() {
	const { useTrash, trashDays } = settings;
	if (!useTrash || trashDays === null) return;
	try {
		const { count } = await purgeTrash(
			trashDays,
			platform().notes,
			platform().attachments,
			platform().media
		);
		if (count) {
			await noteList.refresh();
		}
	} catch (error) {
		notices.error(m['errors.empty_trash'](), error);
	}
}
