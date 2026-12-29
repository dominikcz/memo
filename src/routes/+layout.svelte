<script lang="ts">
	import { afterNavigate } from '$app/navigation';
	import favicon from '#lib/assets/favicon.svg';
	import Notices from '#lib/components/Notices.svelte';
	import { markReturnable } from '#lib/state/navigation.ts';
	import '#lib/app.css';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();

	afterNavigate(({ type, to }) => {
		// Only these navigations start inside the app, so “back” stays within it.
		if (to && (type === 'link' || type === 'goto')) markReturnable(to.url.pathname);
	});
</script>

<svelte:head>
	<link rel="icon" href={favicon} />
</svelte:head>

{@render children()}
<Notices />
