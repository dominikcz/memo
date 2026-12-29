<script lang="ts">
	import Bell from '@lucide/svelte/icons/bell';
	import Square from '@lucide/svelte/icons/square';
	import SquareCheck from '@lucide/svelte/icons/square-check';
	import Star from '@lucide/svelte/icons/star';
	import { resolve } from '$app/paths';
	import { cardLabels } from '../domain/list.ts';
	import { NOTE_COLOR_LABELS, stripLeadingStars, type Note } from '../domain/note.ts';
	import { formatDateTime } from '../domain/reminder.ts';
	import { cardDeadline, cardPreview } from '../markdown/card-cache.ts';
	import type { PreviewLine } from '../markdown/outline.ts';
	import CardImage from './CardImage.svelte';

	let { note }: { note: Note } = $props();

	const preview = $derived(cardPreview(note));
	const deadline = $derived(cardDeadline(note));
	const labels = $derived(cardLabels(note.labels));
	const title = $derived(stripLeadingStars(note.title));
	const updated = $derived(
		new Date(note.updatedAt).toLocaleDateString('en-GB', {
			day: 'numeric',
			month: 'short',
			year: 'numeric'
		})
	);
</script>

{#snippet line(item: PreviewLine)}
	<li class={[item.kind, { checked: item.checked }]}>
		{#if item.kind === 'task'}
			<span class="marker" role="img" aria-label={item.checked ? 'done' : 'to do'}>
				{#if item.checked}<SquareCheck size={15} />{:else}<Square size={15} />{/if}
			</span>
		{:else if item.kind === 'bullet'}
			<span class="marker" aria-hidden="true">•</span>
		{:else if item.kind === 'number'}
			<span class="marker" aria-hidden="true">{item.number}.</span>
		{/if}
		{#if item.important}
			<span class="star" role="img" aria-label="important">
				<Star size={13} fill="currentColor" />
			</span>
		{/if}
		<span class="text">{item.text}</span>
	</li>
{/snippet}

<a class="card" href={resolve('/note/[id]', { id: note.id })}>
	<!-- Color and star stay visible for a note without a title too. -->
	{#if title || note.color || note.important}
		<div class="heading">
			{#if note.color}
				<span
					class="color"
					role="img"
					aria-label="color {NOTE_COLOR_LABELS[note.color]}"
					style:background="var(--note-{note.color})"
				></span>
			{/if}
			{#if title}
				<h2>{title}</h2>
			{/if}
			{#if note.important}
				<span class="star" role="img" aria-label="important note">
					<Star size={16} fill="currentColor" />
				</span>
			{/if}
		</div>
	{/if}

	{#if preview.image}
		<CardImage src={preview.image.src} alt={preview.image.alt} />
	{/if}

	{#if preview.kind === 'lines'}
		<ul class="preview">
			{#each preview.lines as item, index (index)}
				{@render line(item)}
			{/each}
		</ul>
	{:else}
		<ul class="preview">
			{#each preview.open as item, index (index)}
				{@render line(item)}
			{/each}
		</ul>
		{#if preview.done.length}
			<p class="done-header">Done</p>
			<ul class="preview">
				{#each preview.done as item, index (index)}
					{@render line(item)}
				{/each}
			</ul>
		{/if}
	{/if}

	<footer>
		<span>{updated}</span>
		{#if deadline}
			<span class="deadline" aria-label="due {formatDateTime(deadline)}">
				<Bell size={12} />
				{formatDateTime(deadline)}
			</span>
		{/if}
		{#if labels.shown.length}
			<ul class="tags" aria-label="Labels">
				{#each labels.shown as label (label)}
					<li>{label}</li>
				{/each}
				{#if labels.more}
					<li>+{labels.more}</li>
				{/if}
			</ul>
		{/if}
	</footer>
</a>

<style>
	.card {
		display: flex;
		flex-direction: column;
		gap: 8px;
		min-width: 0;
		padding: 14px;
		border: 1px solid var(--border);
		border-radius: var(--radius);
		background: var(--surface);
		color: inherit;
		text-decoration: none;
	}

	.card:hover {
		border-color: var(--accent);
	}

	.heading {
		display: flex;
		align-items: center;
		gap: 8px;
	}

	h2 {
		margin: 0;
		overflow: hidden;
		font-size: 1rem;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.color {
		flex: none;
		width: 12px;
		height: 12px;
		border-radius: 3px;
	}

	.star {
		display: inline-flex;
		flex: none;
		color: var(--star);
	}

	ul {
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.preview:empty {
		display: none;
	}

	.preview li {
		display: flex;
		align-items: center;
		gap: 6px;
		line-height: 1.5;
	}

	.marker {
		display: inline-flex;
		flex: none;
		color: var(--muted);
	}

	.text {
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.heading .text,
	li.heading {
		font-weight: 600;
	}

	.checked .text {
		color: var(--muted);
		text-decoration: line-through;
	}

	.done-header {
		margin: 0;
		color: var(--muted);
		font-size: 0.75rem;
		font-weight: 600;
	}

	footer {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 8px;
		margin-top: auto;
		padding-top: 4px;
		color: var(--muted);
		font-size: 0.75rem;
	}

	.deadline {
		display: inline-flex;
		align-items: center;
		gap: 3px;
	}

	.tags {
		display: flex;
		flex-wrap: wrap;
		gap: 4px;
		margin-left: auto;
	}

	.tags li {
		padding: 0 8px;
		border-radius: 999px;
		background: var(--subtle);
		overflow-wrap: anywhere;
	}
</style>
