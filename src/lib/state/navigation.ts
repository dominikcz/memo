/**
 * Whether “back” from a given address leads to an app view. `sessionStorage`
 * keeps this across page reloads too.
 */
import { goto } from '$app/navigation';
import { resolve } from '$app/paths';
import { page } from '$app/state';

const key = (pathname: string) => `memo:can-go-back:${pathname}`;

export const markReturnable = (pathname: string) => sessionStorage.setItem(key(pathname), '1');

export function canGoBack(pathname = location.pathname) {
	return sessionStorage.getItem(key(pathname)) === '1';
}

/** Closes the view without adding history entries. */
export async function closeView() {
	if (canGoBack()) history.back();
	else await goto(resolve('/'), { replace: true });
}

/** Gives the open view its own address without reloading it or moving the cursor. */
export async function replaceAddress(url: string) {
	const returnable = canGoBack();
	// The caller resolves the route.
	// eslint-disable-next-line svelte/no-navigation-without-resolve
	await goto(url, { replace: true, reset: false });
	// The layout has just marked the new address; keep what was true for the old one.
	if (!returnable) sessionStorage.removeItem(key(location.pathname));
}

/** Changes of the history take a moment, so each waits for the one before. */
let queue: Promise<unknown> = Promise.resolve();

/**
 * Selecting notes is no view of its own, but gets a history entry, so that “back” ends it. On a
 * phone “back” would otherwise leave the app.
 */
export function enterSelecting() {
	queue = queue.then(() =>
		goto(resolve('/'), { state: { selecting: true }, shallow: true, reset: false })
	);
}

/** Drops that entry when selecting ends in another way. */
export function leaveSelecting() {
	queue = queue.then(() => {
		if (!page.state.selecting) return;
		const left = new Promise((done) => addEventListener('popstate', done, { once: true }));
		history.back();
		return left;
	});
}
