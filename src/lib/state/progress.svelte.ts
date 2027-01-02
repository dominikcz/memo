/** Work that takes a while and must not be interrupted, shown by `ProgressDialog`. */
export type Stage =
	| 'reading_attachments'
	| 'packing'
	| 'encrypting'
	| 'saving'
	| 'reading_files'
	| 'decrypting'
	| 'unpacking'
	| 'saving_attachments'
	| 'importing';

/** The stages of a piece of work with how long each is expected to take, compared with others. */
export type Plan = readonly (readonly [Stage, number])[];

/** Before that much time and work, an estimate would be a guess. */
const ENOUGH = { milliseconds: 1500, done: 0.05 };

class Progress {
	/** `done` is about the whole work, from 0 to 1; `left` is in seconds, `null` while unknown. */
	current = $state.raw<{ stage: Stage; done: number; left: number | null } | null>(null);

	#plan: Plan = [];
	#done = 0;
	/** Time spent working so far, without the pauses for questions. */
	#spent = 0;
	#since: number | null = null;

	start(plan: Plan) {
		this.hide();
		this.#plan = plan;
		this.#done = 0;
		this.#spent = 0;
		this.show(plan[0][0]);
	}

	/** Tells how far a stage of the plan is; the stages before it are taken as over. */
	show(stage: Stage, done = 0) {
		this.#since ??= Date.now();
		const index = this.#plan.findIndex(([name]) => name === stage);
		const sum = (parts: Plan) => parts.reduce((total, [, weight]) => total + weight, 0);
		const before = sum(this.#plan.slice(0, index)) + this.#plan[index][1] * done;
		// A stage may come again, such as with a second file, and the bar must not go back.
		this.#done = Math.max(this.#done, before / sum(this.#plan));

		const spent = this.#spent + Date.now() - this.#since;
		const known = spent >= ENOUGH.milliseconds && this.#done >= ENOUGH.done;
		const left = known ? Math.ceil((spent * (1 - this.#done)) / this.#done / 1000) : null;
		this.current = { stage, done: this.#done, left };
	}

	/** Until the next `show`, such as while the user is asked something. */
	hide() {
		if (this.#since !== null) this.#spent += Date.now() - this.#since;
		this.#since = null;
		this.current = null;
	}
}

export const progress = new Progress();
