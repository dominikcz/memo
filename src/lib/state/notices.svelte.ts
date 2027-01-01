import { toast } from 'svelte-sonner';
import { m } from '../paraglide/messages.js';

/** How long an action can be undone, in milliseconds. */
export const UNDO_TIME = 10_000;

interface Choice {
	label: string;
	onClick: () => void;
}

/** Messages for the user; errors stay until dismissed, so nothing gets lost in the console. */
class Notices {
	/** The notes that each offer to undo would change. */
	#offers = new Map<string | number, readonly string[]>();
	#next = 0;

	error(context: string, error?: unknown) {
		if (error !== undefined) console.error(context, error);
		const detail = error instanceof Error && error.message ? ` (${error.message})` : '';
		// The message is the id as well, so that it is not shown twice.
		const message = context + detail;
		toast.error(message, { id: message, duration: Infinity, important: true });
	}

	/** A confirmation that disappears by itself. */
	info(message: string) {
		toast.info(message, { id: message, duration: 5000 });
	}

	/** A question or a hint that waits until answered or dismissed, without getting in the way. */
	offer(id: string, message: string, { accept, refuse }: { accept?: Choice; refuse?: Choice }) {
		toast.info(message, { id, duration: Infinity, action: accept, cancel: refuse });
	}

	/** A new version of the app is ready to take over. */
	update(apply: () => void) {
		toast.info(m['app.new_version'](), {
			id: 'update',
			duration: Infinity,
			action: { label: m['app.reload'](), onClick: apply }
		});
	}

	/** A confirmation with a button that takes the action back. */
	undoable(message: string, undo: () => void, about: readonly string[] = []) {
		const id = `undo-${this.#next++}`;
		const withdraw = () => void this.#offers.delete(id);
		this.#offers.set(id, about);
		toast.success(message, {
			id,
			duration: UNDO_TIME,
			action: { label: m['common.undo'](), onClick: () => undo() },
			onDismiss: withdraw,
			onAutoClose: withdraw
		});
		return id;
	}

	/** Withdraws the offers to undo anything done to a note, e.g. once it is edited. */
	forget(noteId: string) {
		for (const [id, about] of this.#offers) {
			if (about.includes(noteId)) this.dismiss(id);
		}
	}

	dismiss(id: string | number) {
		this.#offers.delete(id);
		toast.dismiss(id);
	}
}

export const notices = new Notices();
