/** Errors shown to the user - nothing gets silently lost in the console. */
class Notices {
	items = $state<{ id: number; message: string }[]>([]);
	#next = 0;

	error(context: string, error?: unknown) {
		if (error !== undefined) console.error(context, error);
		const detail = error instanceof Error && error.message ? ` (${error.message})` : '';
		const message = context + detail;
		if (!this.items.some((item) => item.message === message)) {
			this.items.push({ id: this.#next++, message });
		}
	}

	dismiss(id: number) {
		this.items = this.items.filter((item) => item.id !== id);
	}
}

export const notices = new Notices();
