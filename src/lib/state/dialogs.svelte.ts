/** Questions asked in a dialog of the app, in place of `confirm()`. */
export interface Question {
	title: string;
	message?: string;
	/** Text of the button that agrees. */
	confirm: string;
	cancel?: string;
	/** Something is lost by agreeing, so the other button gets the focus. */
	danger?: boolean;
}

class Dialogs {
	current = $state.raw<(Question & { answer: (agreed: boolean) => void }) | null>(null);

	/** `false` when dismissed, also by a question asked after this one. */
	ask(question: Question): Promise<boolean> {
		this.current?.answer(false);
		return new Promise((resolve) => {
			const answer = (agreed: boolean) => {
				if (this.current?.answer === answer) this.current = null;
				resolve(agreed);
			};
			this.current = { ...question, answer };
		});
	}
}

export const dialogs = new Dialogs();
