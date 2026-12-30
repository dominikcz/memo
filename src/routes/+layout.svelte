<script lang="ts">
	import { afterNavigate } from '$app/navigation';
	import favicon from '#lib/assets/favicon.svg';
	import Notices from '#lib/components/Notices.svelte';
	import Welcome from '#lib/components/Welcome.svelte';
	import { markReturnable } from '#lib/state/navigation.ts';
	import { settings } from '#lib/state/settings.svelte.ts';
	import { purgeExpired } from '#lib/state/trash.ts';
	import '#lib/app.css';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();

	afterNavigate(({ type, to }) => {
		// Only these navigations start inside the app, so “back” stays within it.
		if (to && (type === 'link' || type === 'goto')) markReturnable(to.url.pathname);
	});

	// Emptying the trash runs in the background: on start, hourly and after a settings change.
	$effect(() => {
		void purgeExpired();
		const timer = setInterval(() => void purgeExpired(), 60 * 60 * 1000);
		return () => clearInterval(timer);
	});
</script>

<svelte:head>
	<link rel="icon" href={favicon} />
</svelte:head>

<svelte:document
	onvisibilitychange={() => document.visibilityState === 'visible' && void purgeExpired()}
/>

{#if settings.onboarded}
	{@render children()}
{:else}
	<Welcome />
{/if}
<Notices />
