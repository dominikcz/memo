<script lang="ts">
	import ArrowLeft from '@lucide/svelte/icons/arrow-left';
	import type { Snippet } from 'svelte';

	interface Props {
		title: string;
		onback: () => void;
		actions?: Snippet;
	}

	let { title, onback, actions }: Props = $props();
</script>

<header>
	<button type="button" class="icon-button" aria-label="Back" title="Back" onclick={onback}>
		<ArrowLeft size={22} />
	</button>
	<h1>{title}</h1>
	{@render actions?.()}
</header>

<style>
	header {
		position: sticky;
		top: 0;
		z-index: 2;
		display: flex;
		align-items: center;
		gap: 8px;
		margin-bottom: 20px;
		padding-block: 10px;
		background: var(--bg);
	}

	h1 {
		flex: 1;
		margin: 0;
		color: var(--accent);
		font-size: 1.15rem;
	}
</style>
