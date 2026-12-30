<!-- One parameter: what it is, what it does, the control and its effect. -->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import { fold } from '../../domain/list.ts';
	import { getFilter } from './filter.ts';
	import Preview from './Preview.svelte';

	interface Props {
		title: string;
		description: string;
		/** Words of the choices, which the filter looks for besides the title and description. */
		keywords?: string;
		children: Snippet;
		preview?: Snippet;
	}

	let { title, description, keywords = '', children, preview }: Props = $props();

	const id = $props.id();
	const filter = getFilter();
	const text = $derived(fold(`${title} ${description} ${keywords}`));
	const shown = $derived(filter.words.every((word) => text.includes(word)));
</script>

<!-- Hidden rather than removed, so that filtering does not reset what was done in it. -->
<section class="setting" aria-labelledby="{id}-title" hidden={!shown}>
	<h3 id="{id}-title">{title}</h3>
	<p class="description">{description}</p>
	{@render children()}
	{#if preview}
		<Preview>
			{@render preview()}
		</Preview>
	{/if}
</section>

<style>
	.setting {
		display: grid;
		gap: 10px;
		min-width: 0;
		padding: 16px;
		border: 1px solid var(--border);
		border-radius: var(--radius);
		background: var(--surface);
	}

	.setting[hidden] {
		display: none;
	}

	h3 {
		margin: 0;
		font-size: 1rem;
	}

	.description {
		margin: -6px 0 0;
		color: var(--muted);
		font-size: 0.875rem;
	}
</style>
