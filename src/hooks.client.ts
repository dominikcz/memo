import type { ClientInit } from '@sveltejs/kit/hooks';
import { providePlatform } from '#lib/platform/registry.ts';
import { webPlatform } from '#lib/platform/web.ts';

export const init: ClientInit = () => providePlatform(webPlatform);
