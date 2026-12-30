/** Removes what has been in the trash longer than the settings allow. */
import { attachmentStore, mediaResolver, noteStore } from '../platform/web.ts';
import { purgeTrash } from '../storage/note-actions.ts';
import { noteList } from './note-list.svelte.ts';
import { notices } from './notices.svelte.ts';
import { settings } from './settings.svelte.ts';

export async function purgeExpired() {
	const { useTrash, trashDays } = settings;
	if (!useTrash || trashDays === null) return;
	try {
		if (await purgeTrash(trashDays, noteStore, attachmentStore, mediaResolver)) {
			await noteList.refresh();
		}
	} catch (error) {
		notices.error('Failed to empty the trash', error);
	}
}
