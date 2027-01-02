<script lang="ts">
	import { afterNavigate, beforeNavigate, goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import favicon from '#lib/assets/favicon.svg';
	import ConfirmDialog from '#lib/components/ConfirmDialog.svelte';
	import Notices from '#lib/components/Notices.svelte';
	import ProgressDialog from '#lib/components/ProgressDialog.svelte';
	import Welcome from '#lib/components/Welcome.svelte';
	import { platform } from '#lib/platform/registry.ts';
	import { dialogs } from '#lib/state/dialogs.svelte.ts';
	import { deleteLeftovers } from '#lib/state/leftovers.ts';
	import { markReturnable } from '#lib/state/navigation.ts';
	import { notices } from '#lib/state/notices.svelte.ts';
	import { announceDue, REMINDER_INTERVAL } from '#lib/state/reminders.ts';
	import { settings } from '#lib/state/settings.svelte.ts';
	import { purgeExpired } from '#lib/state/trash.ts';
	import '#lib/app.css';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();

	// “Back” leaves the screen the open question was about.
	beforeNavigate(({ type }) => {
		if (type === 'popstate') dialogs.current?.answer(false);
	});

	afterNavigate(({ type, to }) => {
		// Only these navigations start inside the app, so “back” stays within it.
		if (to && (type === 'link' || type === 'goto')) markReturnable(to.url.pathname);
	});

	$effect(() => platform().shown());

	$effect(() => platform().updates.watch((apply) => notices.update(apply)));

	$effect(() =>
		platform().notifications.watchOpen((id) => void goto(resolve('/note/[[id]]', { id })))
	);

	$effect(() => {
		void announceDue();
		if (!settings.notifications) return;
		const timer = setInterval(() => void announceDue(), REMINDER_INTERVAL);
		return () => clearInterval(timer);
	});

	$effect(() => void deleteLeftovers());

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
	onvisibilitychange={() => {
		if (document.visibilityState !== 'visible') return;
		void purgeExpired();
		void announceDue();
	}}
/>

{#if settings.onboarded}
	{@render children()}
{:else}
	<Welcome />
{/if}
<ConfirmDialog />
<ProgressDialog />
<Notices />
