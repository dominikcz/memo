<script lang="ts">
	import Plus from '@lucide/svelte/icons/plus';
	import Settings from '@lucide/svelte/icons/settings';
	import Star from '@lucide/svelte/icons/star';
	import { browser } from '$app/env';
	import { resolve } from '$app/paths';
	import NoteCard from '#lib/components/NoteCard.svelte';
	import {
		allLabels,
		filterNotes,
		NO_LABEL,
		SORT_LABELS,
		SORT_MODES,
		sortNotes
	} from '#lib/domain/list.ts';
	import { listView, selectedLabels } from '#lib/state/list-view.svelte.ts';
	import { noteList } from '#lib/state/note-list.svelte.ts';

	if (browser) void noteList.refresh();

	const labels = $derived(allLabels(noteList.items ?? []));
	/** A label that no note has anymore stops filtering. */
	const selected = $derived(
		new Set([...selectedLabels].filter((value) => value === NO_LABEL || labels.includes(value)))
	);
	const visible = $derived(sortNotes(filterNotes(noteList.items ?? [], selected), listView.sort));

	function toggle(value: string) {
		if (selectedLabels.has(value)) selectedLabels.delete(value);
		else selectedLabels.add(value);
	}
</script>

<svelte:head>
	<title>Memo</title>
</svelte:head>

<main class="page">
	<header>
		<h1>Memo</h1>
		<a class="icon-button" href={resolve('/important')} aria-label="Important" title="Important">
			<Star size={20} />
		</a>
		<a class="icon-button" href={resolve('/settings')} aria-label="Settings" title="Settings">
			<Settings size={20} />
		</a>
	</header>

	<div class="bar">
		<!-- Comes first so that the label chips can wrap around and below it. -->
		<select aria-label="Sort order" bind:value={listView.sort}>
			{#each SORT_MODES as mode (mode)}
				<option value={mode}>{SORT_LABELS[mode]}</option>
			{/each}
		</select>
		<div class="labels" role="group" aria-label="Label filter">
			<button
				type="button"
				class="chip"
				aria-pressed={selected.size === 0}
				onclick={() => selectedLabels.clear()}
			>
				All
			</button>
			{#each [NO_LABEL, ...labels] as value (value)}
				<button
					type="button"
					class="chip"
					aria-pressed={selected.has(value)}
					onclick={() => toggle(value)}
				>
					{value === NO_LABEL ? 'No label' : value}
				</button>
			{/each}
		</div>
	</div>

	{#if noteList.items === null}
		<p class="muted">Loading…</p>
	{:else if visible.length === 0}
		<p class="muted">
			{noteList.items.length
				? 'No notes for the selected labels.'
				: "You don't have any notes yet."}
		</p>
	{:else}
		<ul class="cards" aria-label="Notes">
			{#each visible as note (note.id)}
				<li><NoteCard {note} /></li>
			{/each}
		</ul>
	{/if}
</main>

<a class="fab" href={resolve('/note')} aria-label="New note" title="New note">
	<Plus size={26} />
</a>

<style>
	main {
		padding-bottom: 96px;
	}

	header {
		display: flex;
		align-items: center;
		gap: 4px;
		padding-block: 10px;
	}

	h1 {
		flex: 1;
		margin: 0;
		font-size: 1.25rem;
	}

	.bar {
		display: flow-root;
		margin-bottom: 8px;
	}

	.labels .chip {
		margin: 0 6px 6px 0;
		vertical-align: top;
		overflow-wrap: anywhere;
	}

	select {
		float: right;
		max-width: 45%;
		margin-left: 12px;
		padding-block: 4px;
		font-size: 0.875rem;
	}

	.fab {
		position: fixed;
		right: max(20px, env(safe-area-inset-right));
		bottom: max(20px, env(safe-area-inset-bottom));
		display: grid;
		place-items: center;
		width: 56px;
		height: 56px;
		border-radius: 16px;
		background: var(--accent);
		color: var(--accent-text);
		box-shadow: 0 6px 18px rgb(0 0 0 / 0.3);
	}
</style>
