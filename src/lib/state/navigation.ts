/**
 * Whether “back” from a given address leads to an app view. `sessionStorage`
 * keeps this across page reloads too.
 */
import { goto } from '$app/navigation';
import { resolve } from '$app/paths';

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
