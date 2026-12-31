/** Actions that are shown at once and can be taken back for a while. */
import { m } from '../paraglide/messages.js';
import type { Undo } from '../storage/note-actions.ts';
import { noteList } from './note-list.svelte.ts';
import { notices } from './notices.svelte.ts';

export function offerUndo(
	message: string,
	undo: () => Promise<unknown>,
	noteIds: readonly string[] = []
) {
	const run = async () => {
		try {
			await undo();
		} catch (error) {
			notices.error(m['errors.undo'](), error);
		}
		await noteList.refresh();
	};
	return notices.undoable(message, () => void run(), noteIds);
}

/**
 * Shows the outcome of an action before it is stored, with an offer to undo it. When storing
 * fails, the screen goes back to what it was.
 */
export async function perform({
	message,
	failure,
	noteIds,
	preview,
	run
}: {
	message: string;
	failure: string;
	noteIds: readonly string[];
	/** Changes what is on screen and in the settings; returns how to put it back. */
	preview: () => () => void;
	/** Stores the change; returns how to take it out of storage again. */
	run: () => Promise<Undo>;
}) {
	const revert = preview();
	const stored = run();
	const notice = offerUndo(
		message,
		async () => {
			// Waits for the change to be stored; a failed one has been reported and reverted.
			const undo = await stored.catch(() => null);
			if (!undo) return;
			revert();
			await undo();
		},
		noteIds
	);
	try {
		await stored;
	} catch (error) {
		notices.dismiss(notice);
		revert();
		notices.error(failure, error);
	}
	await noteList.refresh();
}
