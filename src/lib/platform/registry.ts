/**
 * The platform services the app works with. The entry point of each platform provides its own
 * implementation before anything is shown.
 */
import type { Platform } from './types.ts';

let current: Platform | null = null;

export function providePlatform(implementation: Platform) {
	current = implementation;
}

export function platform(): Platform {
	if (!current) throw new Error('No platform services were provided');
	return current;
}
