import type { ClientInit } from '@sveltejs/kit/hooks';
import { providePlatform } from '#lib/platform/registry.ts';
import { webPlatform } from '#lib/platform/web.ts';
import { loadSettings } from '#lib/state/settings.svelte.ts';

export const init: ClientInit = async () => {
	providePlatform(webPlatform);
	await loadSettings();
};
