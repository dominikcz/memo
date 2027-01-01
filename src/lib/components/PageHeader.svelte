<script lang="ts">
	import ArrowLeft from '@lucide/svelte/icons/arrow-left';
	import type { Snippet } from 'svelte';
	import { m } from '../paraglide/messages.js';

	interface Props {
		title: string;
		onback: () => void;
		actions?: Snippet;
		/** A second row that stays on screen with the title. */
		below?: Snippet;
	}

	let { title, onback, actions, below }: Props = $props();
</script>

<header>
	<div class="bar">
		<button
			type="button"
			class="icon-button"
			aria-label={m['common.back']()}
			title={m['common.back']()}
			onclick={onback}
		>
			<ArrowLeft size={22} />
		</button>
		<h1>{title}</h1>
		{@render actions?.()}
	</div>
	{@render below?.()}
</header>

<style>
	header {
		position: sticky;
		top: 0;
		z-index: 2;
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: 8px;
		margin-bottom: 20px;
		padding-block: calc(10px + var(--safe-top)) 10px;
		background: var(--bg);
	}

	.bar {
		display: flex;
		align-items: center;
		gap: 8px;
	}

	h1 {
		flex: 1;
		margin: 0;
		color: var(--accent);
		font-size: 1.15rem;
	}
</style>
