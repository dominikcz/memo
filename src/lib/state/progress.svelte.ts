/** Work that takes a while and must not be interrupted, shown by `ProgressDialog`. */
export type Stage =
	| 'reading_attachments'
	| 'packing'
	| 'encrypting'
	| 'saving'
	| 'reading_files'
	| 'decrypting'
	| 'importing';

class Progress {
	/** `done` from 0 to 1, `null` where it cannot be told. */
	current = $state.raw<{ stage: Stage; done: number | null } | null>(null);

	show(stage: Stage, done: number | null = null) {
		this.current = { stage, done };
	}

	hide() {
		this.current = null;
	}
}

export const progress = new Progress();
