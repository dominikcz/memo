import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { progress } from './progress.svelte.ts';

const seen = () => ({
	done: Math.round(progress.current!.done * 100),
	left: progress.current!.left
});

describe('Progress of long work', () => {
	beforeEach(() => vi.useFakeTimers());
	afterEach(() => {
		progress.hide();
		vi.useRealTimers();
	});

	it('counts each stage by its weight, and never goes back', () => {
		progress.start([
			['reading_files', 1],
			['decrypting', 1],
			['importing', 2]
		]);
		progress.show('decrypting', 0.5);
		expect(seen().done).toBe(38);
		progress.show('reading_files');
		expect(seen().done).toBe(38);
		progress.show('importing', 0.5);
		expect(seen().done).toBe(75);
	});

	it('estimates the time left from the time spent working, not waiting for the user', () => {
		progress.start([
			['reading_attachments', 1],
			['saving', 3]
		]);
		progress.show('reading_attachments', 1);
		// Too early to tell.
		expect(seen().left).toBeNull();
		vi.advanceTimersByTime(5000);
		progress.hide();
		vi.advanceTimersByTime(60_000);
		progress.show('saving');
		expect(seen()).toEqual({ done: 25, left: 15 });
		vi.advanceTimersByTime(5000);
		progress.show('saving', 2 / 3);
		expect(seen()).toEqual({ done: 75, left: 4 });
	});
});
