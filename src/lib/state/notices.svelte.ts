/** Messages for the user; errors stay until dismissed, so nothing gets lost in the console. */
class Notices {
	items = $state<{ id: number; message: string; info?: boolean }[]>([]);
	#next = 0;

	error(context: string, error?: unknown) {
		if (error !== undefined) console.error(context, error);
		const detail = error instanceof Error && error.message ? ` (${error.message})` : '';
		this.#add(context + detail);
	}

	/** A confirmation that disappears by itself. */
	info(message: string) {
		const id = this.#add(message, true);
		if (id !== undefined) setTimeout(() => this.dismiss(id), 5000);
	}

	#add(message: string, info?: boolean) {
		if (this.items.some((item) => item.message === message)) return undefined;
		const id = this.#next++;
		this.items.push({ id, message, info });
		return id;
	}

	dismiss(id: number) {
		this.items = this.items.filter((item) => item.id !== id);
	}
}

export const notices = new Notices();
