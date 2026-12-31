<script lang="ts">
	import Bell from '@lucide/svelte/icons/bell';
	import Check from '@lucide/svelte/icons/check';
	import Square from '@lucide/svelte/icons/square';
	import SquareCheck from '@lucide/svelte/icons/square-check';
	import Star from '@lucide/svelte/icons/star';
	import { tick } from 'svelte';
	import { resolve } from '$app/paths';
	import { formatDate } from '../domain/date-format.ts';
	import { cardLabels } from '../domain/list.ts';
	import { stripLeadingStars, type Note } from '../domain/note.ts';
	import { findColor, inkFor } from '../domain/palette.ts';
	import { parseDateTime } from '../domain/reminder.ts';
	import { colorName } from '../i18n.ts';
	import { cardDeadline, cardMedia, cardPreview } from '../markdown/card-cache.ts';
	import type { PreviewLine } from '../markdown/outline.ts';
	import { m } from '../paraglide/messages.js';
	import { dateStyle, settings } from '../state/settings.svelte.ts';
	import { longPress } from './long-press.ts';
	import MediaCarousel from './MediaCarousel.svelte';

	interface Props {
		note: Note;
		/** Unfinished tasks only, the important ones first. */
		focusImportant?: boolean;
		/** A card that only shows what a setting does: it cannot be opened. */
		sample?: boolean;
		/** Overrides the setting, to show the choices side by side. */
		colorStyle?: typeof settings.colorStyle;
		/** Set where notes can be selected; `selecting` turns the card into a checkbox. */
		onselect?: () => void;
		selecting?: boolean;
		selected?: boolean;
	}

	let {
		note,
		focusImportant = false,
		sample = false,
		colorStyle = settings.colorStyle,
		onselect,
		selecting = false,
		selected = false
	}: Props = $props();

	const href = $derived(resolve('/note/[[id]]', { id: note.id }));
	const preview = $derived(
		cardPreview(note, {
			doneOrder: settings.doneOrder,
			groupDone: settings.groupDone,
			focusImportant
		})
	);
	const showMedia = $derived(note.type === 'todo' ? settings.todoImages : settings.noteImages);
	const media = $derived(showMedia ? cardMedia(note) : []);
	const lines = $derived(
		preview.kind === 'lines' ? preview.lines : [...preview.open, ...preview.done]
	);
	// Below goes the date of the note; that of a task only when the card does not show the task.
	const deadline = $derived.by(() => {
		if (note.remindAt) return note.remindAt;
		const nearest = cardDeadline(note);
		return lines.some((item) => item.remindAt === nearest) ? null : nearest;
	});
	const labels = $derived(cardLabels(note.labels, settings.maxLabels));
	const title = $derived(stripLeadingStars(note.title));
	const color = $derived(findColor(settings.colors, note.color));
	const date = $derived(formatDate(new Date(note.deletedAt ?? note.updatedAt), dateStyle()));
	const formatDue = (value: string) =>
		formatDate(parseDateTime(value), dateStyle(), { withTime: true });

	let card: HTMLDivElement;
	// The same function for the life of the card, so that a hold in progress is not forgotten.
	const press = longPress(() => onselect?.());

	/** The keyboard way into selecting; the focus moves to the checkbox that replaces the link. */
	async function onkeydown(event: KeyboardEvent) {
		if (event.key !== ' ' || !onselect) return;
		event.preventDefault();
		onselect();
		await tick();
		card.querySelector<HTMLElement>('.select')?.focus();
	}
</script>

{#snippet line(item: PreviewLine)}
	<li class={[item.kind, { checked: item.checked }]}>
		{#if item.kind === 'task'}
			<span
				class="marker"
				role="img"
				aria-label={item.checked ? m['card.done']() : m['card.to_do']()}
			>
				{#if item.checked}<SquareCheck size="1em" />{:else}<Square size="1em" />{/if}
			</span>
		{:else if item.kind === 'bullet'}
			<span class="marker" aria-hidden="true">•</span>
		{:else if item.kind === 'number'}
			<span class="marker" aria-hidden="true">{item.number}.</span>
		{/if}
		{#if item.important}
			<span class="star" role="img" aria-label={m['card.important']()}>
				<Star size="0.9em" fill="currentColor" />
			</span>
		{/if}
		<span class="text">{item.text}</span>
		{#if item.remindAt}
			{const due = $derived(formatDue(item.remindAt))}
			<span
				class="task-due"
				role="img"
				aria-label={m['card.due']({ date: due })}
				title={m['card.due_title']({ date: due })}
			>
				<Bell size="1em" />
				<span>{due}</span>
			</span>
		{/if}
	</li>
{/snippet}

<div
	bind:this={card}
	class={['card', color && `color-${colorStyle}`, { selectable: onselect, selected }]}
	style:--note-color={color?.value}
	style:--note-ink={color && inkFor(color.value)}
	{@attach onselect && press}
>
	<div class="content" inert={selecting || sample}>
		{#if media.length}
			<!-- Above the link, because its buttons and players cannot be nested in one. -->
			<MediaCarousel {media} {href} />
		{/if}

		<svelte:element
			this={sample ? 'div' : 'a'}
			role={sample ? undefined : 'link'}
			class="body"
			href={sample ? undefined : href}
			draggable="false"
			{onkeydown}
		>
			<!-- Color and star stay visible for a note without a title too. -->
			{#if title || note.important || (color && colorStyle === 'marker')}
				<div class="heading">
					{#if color}
						<span
							class={colorStyle === 'marker' ? 'color' : 'visually-hidden'}
							role="img"
							aria-label={m['card.color']({ color: colorName(color.value) })}
						></span>
					{/if}
					{#if title}
						<h2>{title}</h2>
					{/if}
					{#if note.important}
						<span class="star" role="img" aria-label={m['card.important_note']()}>
							<Star size="1em" fill="currentColor" />
						</span>
					{/if}
				</div>
			{:else if color}
				<span
					class="visually-hidden"
					role="img"
					aria-label={m['card.color']({ color: colorName(color.value) })}
				></span>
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
					<p class="done-header">{m['card.done_header']()}</p>
					<ul class="preview">
						{#each preview.done as item, index (index)}
							{@render line(item)}
						{/each}
					</ul>
				{/if}
				{#if preview.hiddenDone}
					<p class="done-header">{m['card.done_count']({ count: preview.hiddenDone })}</p>
				{/if}
			{/if}

			<footer>
				<span>{note.deletedAt === null ? date : m['card.deleted']({ date })}</span>
				{#if deadline}
					{const due = $derived(formatDue(deadline))}
					<span class="deadline" aria-label={m['card.due']({ date: due })}>
						<Bell size="1em" />
						{due}
					</span>
				{/if}
				{#if labels.shown.length}
					<ul class="tags" aria-label={m['common.labels']()}>
						{#each labels.shown as label (label)}
							<li>{label}</li>
						{/each}
						{#if labels.more}
							<li>+{labels.more}</li>
						{/if}
					</ul>
				{/if}
			</footer>
		</svelte:element>
	</div>

	{#if selecting}
		<button
			type="button"
			class="select"
			role="checkbox"
			aria-checked={selected}
			aria-label={title ? m['card.select']({ title }) : m['card.select_untitled']()}
			onclick={onselect}
		>
			<span class="mark">
				{#if selected}<Check size={16} />{/if}
			</span>
		</button>
	{/if}
</div>

<style>
	.card {
		position: relative;
		display: flex;
		flex-direction: column;
		min-width: 0;
		border: 1px solid var(--border);
		border-radius: var(--radius);
		background: var(--surface);
		font-size: var(--note-font-size);
	}

	.card:hover {
		border-color: var(--accent);
	}

	.selectable {
		-webkit-touch-callout: none;
		user-select: none;
	}

	.selected {
		border-color: var(--accent);
		box-shadow: 0 0 0 2px var(--accent);
	}

	.color-tint {
		background: color-mix(in srgb, var(--note-color) 18%, var(--surface));
	}

	.color-fill {
		border-color: var(--note-color);
		background: var(--note-color);
	}

	/* The carousel keeps its own colors; only the text takes the ink that suits the note color. */
	.color-fill .body {
		--muted: var(--note-ink);
		--star: var(--note-ink);
		color: var(--note-ink);
	}

	/* A shaded label would cost contrast on some of the colors, so it gets an outline. */
	.color-fill .tags li {
		background: none;
		box-shadow: inset 0 0 0 1px var(--note-ink);
	}

	.content {
		display: contents;
	}

	.body {
		display: flex;
		flex: 1;
		flex-direction: column;
		gap: 8px;
		min-width: 0;
		/* The carousel above spans the whole card, so only the text is padded. */
		padding: 14px;
		border-radius: var(--radius);
		color: inherit;
		text-decoration: none;
	}

	.heading {
		display: flex;
		align-items: center;
		gap: 8px;
	}

	h2 {
		margin: 0;
		overflow: hidden;
		font-size: 1em;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.color {
		flex: none;
		width: 0.75em;
		height: 0.75em;
		border-radius: 3px;
		background: var(--note-color);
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

	/*
	 * Takes the room the text leaves. A date that does not fit wraps to a line that is cut off,
	 * so the bell stays alone and the task readable.
	 */
	.task-due {
		display: flex;
		flex: 1 1 0;
		flex-wrap: wrap;
		align-content: flex-start;
		justify-content: flex-end;
		column-gap: 3px;
		min-width: 1em;
		height: 2em;
		overflow: hidden;
		color: var(--muted);
		font-size: 0.75em;
		line-height: 2em;
		white-space: nowrap;
	}

	.task-due :global(svg) {
		margin-block: 0.5em;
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
		font-size: 0.75em;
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
		font-size: 0.75em;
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

	.select {
		position: absolute;
		inset: 0;
		display: flex;
		justify-content: flex-end;
		align-items: flex-start;
		padding: 6px;
		border: 0;
		border-radius: var(--radius);
		background: transparent;
		cursor: pointer;
	}

	.mark {
		display: grid;
		place-items: center;
		width: 24px;
		height: 24px;
		border: 2px solid var(--accent);
		border-radius: 50%;
		background: var(--surface);
	}

	.selected .mark {
		background: var(--accent);
		color: var(--accent-text);
	}
</style>
