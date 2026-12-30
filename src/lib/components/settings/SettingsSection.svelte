<!--
	A titled group of settings that can be folded. It is hidden when the filter leaves none of
	its settings, and unfolded while filtering, so that nothing found stays out of sight.
-->
<script lang="ts">
	import ChevronDown from '@lucide/svelte/icons/chevron-down';
	import type { Snippet } from 'svelte';
	import { fold } from '../../domain/list.ts';
	import { collapsedSections } from '../../state/settings-view.svelte.ts';
	import { getFilter, setFilter } from './filter.ts';

	interface Props {
		id: string;
		title: string;
		children: Snippet;
	}

	let { id, title, children }: Props = $props();

	const page = getFilter();
	const heading = $derived(fold(title));
	// Words naming the section do not have to appear in its settings as well.
	setFilter({
		get words() {
			return page.words.filter((word) => !heading.includes(word));
		}
	});

	const filtering = $derived(page.words.length > 0);
	const open = $derived(filtering || !collapsedSections.has(id));

	function toggle() {
		if (open) collapsedSections.add(id);
		else collapsedSections.delete(id);
	}
</script>

<div class="section" {id}>
	<h2>
		{#if filtering}
			{title}
		{:else}
			<button type="button" aria-expanded={open} aria-controls="{id}-settings" onclick={toggle}>
				{title}
				<ChevronDown size={20} class={open ? 'open' : ''} />
			</button>
		{/if}
	</h2>
	<div class="group" id="{id}-settings" hidden={!open}>
		{@render children()}
	</div>
</div>

<style>
	/* Room for the sticky header and its links when one of them scrolls here. */
	.section {
		scroll-margin-top: 6.5rem;
	}

	.section:not(:has(:global(.setting:not([hidden])))) {
		display: none;
	}

	h2 {
		margin: 24px 0 10px;
		border-bottom: 1px solid var(--border);
		color: var(--accent);
		font-size: 1.05rem;
		line-height: 44px;
	}

	button {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 8px;
		width: 100%;
		padding: 0;
		border: 0;
		background: none;
		color: inherit;
		font-weight: inherit;
		line-height: inherit;
		text-align: left;
		cursor: pointer;
	}

	button :global(svg) {
		flex: none;
		transition: rotate 0.15s;
	}

	button :global(svg.open) {
		rotate: 180deg;
	}

	.group {
		display: grid;
		gap: 12px;
	}

	.group[hidden] {
		display: none;
	}
</style>
