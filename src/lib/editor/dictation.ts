/** The spaces a dictated phrase needs to stand between the text before and after it. */
export const spacing = (before: string, after: string) => ({
	lead: /\S$/.test(before) ? ' ' : '',
	// A selection often takes the space after a word with it.
	trail: /^[\p{L}\p{N}]/u.test(after) ? ' ' : ''
});
