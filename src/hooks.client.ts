import type { ClientInit } from '@sveltejs/kit/hooks';
import { providePlatform } from '#lib/platform/registry.ts';
import { webPlatform } from '#lib/platform/web.ts';
import { announceSoon } from '#lib/state/reminders.ts';
import { loadSettings } from '#lib/state/settings.svelte.ts';

export const init: ClientInit = async () => {
	// Known when building, so neither build has the code of the other.
	if (import.meta.env.MODE === 'app') {
		const { createCapacitorPlatform } = await import('#lib/platform/capacitor/index.ts');
		providePlatform(await createCapacitorPlatform(announceSoon));
	} else {
		providePlatform(webPlatform);
	}
	await loadSettings();
};
