/**
 * Attachments no note refers to, such as a removed photo or a file added to a note that was
 * dropped. They stay until the app is started again, because undo or pasting into another note
 * may still bring them back.
 */
import { m } from '../paraglide/messages.js';
import { platform } from '../platform/registry.ts';
import { deleteUnreferenced } from '../storage/cleanup.ts';
import { notices } from './notices.svelte.ts';

export async function deleteLeftovers() {
	const { notes, attachments, windows } = platform();
	try {
		// Another window may have such a file in a note that is being edited.
		await windows.whenAlone(async () => {
			await deleteUnreferenced(await attachments.ids(), notes, attachments);
		});
	} catch (error) {
		notices.error(m['errors.delete_unused'](), error);
	}
}
