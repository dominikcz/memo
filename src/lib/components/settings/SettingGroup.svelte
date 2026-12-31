<!--
	Related parameters in one tile, with one preview of their combined effect if there is any to
	show. Each parameter keeps its own title and description, and the filter hides them one by one.
-->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import Preview from './Preview.svelte';

	interface Props {
		label: string;
		children: Snippet;
		preview?: Snippet;
	}

	let { label, children, preview }: Props = $props();
</script>

<div class="setting-group" role="group" aria-label={label}>
	{@render children()}
	{#if preview}
		<Preview>
			{@render preview()}
		</Preview>
	{/if}
</div>

<style>
	.setting-group {
		display: grid;
		gap: 14px;
		min-width: 0;
		padding: 16px;
		border: 1px solid var(--border);
		border-radius: var(--radius);
		background: var(--surface);
	}

	.setting-group:not(:has(:global(.setting:not([hidden])))) {
		display: none;
	}

	/* The parameters are parts of this tile, not tiles of their own. */
	.setting-group > :global(.setting) {
		padding: 0;
		border: 0;
		border-radius: 0;
		background: none;
	}

	.setting-group > :global(.setting:not([hidden]) ~ .setting:not([hidden])) {
		padding-top: 14px;
		border-top: 1px solid var(--border);
	}
</style>
