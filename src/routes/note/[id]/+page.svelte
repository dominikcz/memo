<script lang="ts">
	import { resolve } from '$app/paths';
	import NoteEditor from '#lib/components/NoteEditor.svelte';
	import PageHeader from '#lib/components/PageHeader.svelte';
	import { noteStore } from '#lib/platform/web.ts';
	import { closeView } from '#lib/state/navigation.ts';
	import type { PageProps } from './$types';

	let { params }: PageProps = $props();

	const loading = $derived(noteStore.get(params.id));
</script>

<svelte:head>
	<title>Edit note - Memo</title>
</svelte:head>

{#snippet problem(message: string)}
	<main class="page">
		<PageHeader title="Edit note" onback={closeView} />
		<p role="alert">{message}</p>
		<a class="button" href={resolve('/')}>Back to list</a>
	</main>
{/snippet}

{#key params.id}
	{#await loading}
		<main class="page"><p class="muted">Loading…</p></main>
	{:then note}
		{#if note}
			<NoteEditor {note} />
		{:else}
			{@render problem('Note not found. It may have been deleted.')}
		{/if}
	{:catch error}
		{@render problem(
			`Failed to load the note: ${error instanceof Error ? error.message : String(error)}`
		)}
	{/await}
{/key}
