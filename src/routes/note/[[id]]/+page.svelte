<script lang="ts">
	import { resolve } from '$app/paths';
	import NoteEditor from '#lib/components/NoteEditor.svelte';
	import PageHeader from '#lib/components/PageHeader.svelte';
	import type { Note } from '#lib/domain/note.ts';
	import { m } from '#lib/paraglide/messages.js';
	import { platform } from '#lib/platform/registry.ts';
	import { closeView } from '#lib/state/navigation.ts';
	import type { PageProps } from './$types';

	let { params }: PageProps = $props();

	/** `note` is `null` for a new one, otherwise the pending read of the stored note. */
	let current: { id: string | undefined; note: Promise<Note | null> | null } | undefined;

	// One editor per note. It has to survive a new note receiving its address.
	const session = $derived.by(() => {
		const { id } = params;
		if (!current || current.id !== id) {
			current = { id, note: id === undefined ? null : platform().notes.get(id) };
		}
		return current;
	});

	function onstored(id: string) {
		current!.id = id;
	}
</script>

<svelte:head>
	<title>{params.id ? m['editor.edit_title']() : m['editor.new_title']()} - Memo</title>
</svelte:head>

{#snippet problem(message: string)}
	<main class="page">
		<PageHeader title={m['editor.edit_title']()} onback={closeView} />
		<p role="alert">{message}</p>
		<a class="button" href={resolve('/')}>{m['editor.back_to_list']()}</a>
	</main>
{/snippet}

{#key session}
	{#if session.note === null}
		<NoteEditor note={null} {onstored} />
	{:else}
		{#await session.note}
			<main class="page"><p class="muted">{m['common.loading']()}</p></main>
		{:then note}
			{#if note}
				<NoteEditor {note} {onstored} />
			{:else}
				{@render problem(m['editor.not_found']())}
			{/if}
		{:catch error}
			{@render problem(
				m['errors.load_note']({ reason: error instanceof Error ? error.message : String(error) })
			)}
		{/await}
	{/if}
{/key}
