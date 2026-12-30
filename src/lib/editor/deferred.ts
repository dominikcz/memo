/**
 * Turning a long document into Markdown on every keystroke makes typing lag, so editors report
 * changes after a pause and `flush` reports them right away.
 */
export function deferred(report: () => void, delay = 300) {
	let timer: ReturnType<typeof setTimeout> | undefined;
	const cancel = () => {
		clearTimeout(timer);
		timer = undefined;
	};
	const flush = () => {
		if (timer === undefined) return;
		cancel();
		report();
	};
	const schedule = () => {
		clearTimeout(timer);
		timer = setTimeout(flush, delay);
	};
	return { schedule, flush, cancel };
}
