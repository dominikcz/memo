<script lang="ts">
	import Star from '@lucide/svelte/icons/star';
	import Square from '@lucide/svelte/icons/square';
	import SquareCheck from '@lucide/svelte/icons/square-check';
	import { browser } from '$app/env';
	import { resolve } from '$app/paths';
	import NoteCard from '#lib/components/NoteCard.svelte';
	import PageHeader from '#lib/components/PageHeader.svelte';
	import { sortNotes } from '#lib/domain/list.ts';
	import { stripLeadingStars } from '#lib/domain/note.ts';
	import { formatDateTime } from '#lib/domain/reminder.ts';
	import { extractTasks, flattenTasks } from '#lib/markdown/outline.ts';
	import { closeView } from '#lib/state/navigation.ts';
	import { noteList } from '#lib/state/note-list.svelte.ts';

	if (browser) void noteList.refresh();

	const sorted = $derived(sortNotes(noteList.items ?? [], 'updated'));
	const notes = $derived(sorted.filter((note) => note.important));
	const tasks = $derived(
		sorted.flatMap((note) =>
			flattenTasks(extractTasks(note.body))
				.filter((task) => task.important)
				.map((task, index) => ({ key: `${note.id}:${index}`, note, task }))
		)
	);
</script>

<svelte:head>
	<title>Important - Memo</title>
</svelte:head>

<main class="page">
	<PageHeader title="Important" onback={closeView} />

	{#if noteList.items === null}
		<p class="muted">Loading…</p>
	{:else if !notes.length && !tasks.length}
		<p class="muted">Nothing has been marked as important yet.</p>
	{:else}
		{#if tasks.length}
			<section aria-labelledby="tasks-heading">
				<h2 id="tasks-heading">Important tasks</h2>
				<ul class="tasks">
					{#each tasks as { key, note, task } (key)}
						{const source = $derived(
							[stripLeadingStars(note.title), task.remindAt && formatDateTime(task.remindAt)]
								.filter(Boolean)
								.join(' · ')
						)}
						<li>
							<a href={resolve('/note/[id]', { id: note.id })}>
								<span role="img" aria-label={task.checked ? 'done' : 'to do'}>
									{#if task.checked}<SquareCheck size={18} />{:else}<Square size={18} />{/if}
								</span>
								<span class="star" aria-hidden="true">
									<Star size={15} fill="currentColor" />
								</span>
								<span class={['text', { checked: task.checked }]}>{task.text}</span>
								<span class="source">{source}</span>
							</a>
						</li>
					{/each}
				</ul>
			</section>
		{/if}

		{#if notes.length}
			<section aria-labelledby="notes-heading">
				<h2 id="notes-heading">Important notes</h2>
				<ul class="cards">
					{#each notes as note (note.id)}
						<li><NoteCard {note} /></li>
					{/each}
				</ul>
			</section>
		{/if}
	{/if}
</main>

<style>
	section {
		margin-bottom: 24px;
	}

	h2 {
		font-size: 0.95rem;
	}

	.tasks {
		display: grid;
		gap: 8px;
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.tasks a {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 8px;
		padding: 10px 12px;
		border: 1px solid var(--border);
		border-radius: var(--radius);
		background: var(--surface);
		color: inherit;
		text-decoration: none;
	}

	.tasks span[role='img'] {
		display: inline-flex;
		color: var(--muted);
	}

	.star {
		display: inline-flex;
		color: var(--star);
	}

	.text {
		flex: 1;
		min-width: 8rem;
		overflow-wrap: anywhere;
	}

	.checked {
		color: var(--muted);
		text-decoration: line-through;
	}

	.source {
		color: var(--muted);
		font-size: 0.8rem;
	}
</style>
