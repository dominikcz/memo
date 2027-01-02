<!-- Shows how far `progress` is, and keeps the rest of the app out of reach meanwhile. -->
<script lang="ts">
	import type { Attachment } from 'svelte/attachments';
	import { m } from '../paraglide/messages.js';
	import { progress } from '../state/progress.svelte.ts';

	const id = $props.id();
	const current = $derived(progress.current);

	const openModal: Attachment<HTMLDialogElement> = (dialog) => {
		dialog.showModal();
		return () => dialog.close();
	};
</script>

{#if current}
	<dialog
		aria-labelledby="{id}-stage"
		{@attach openModal}
		oncancel={(event) => event.preventDefault()}
	>
		<p id="{id}-stage">{m[`progress.${current.stage}`]()}</p>
		<div
			class={['bar', { unknown: current.done === null }]}
			role="progressbar"
			aria-labelledby="{id}-stage"
			aria-valuemin="0"
			aria-valuemax="100"
			aria-valuenow={current.done === null ? undefined : Math.round(current.done * 100)}
		>
			<span style:transform={current.done === null ? undefined : `scaleX(${current.done})`}></span>
		</div>
	</dialog>
{/if}

<style>
	dialog {
		width: min(22rem, calc(100vw - 32px));
		padding: 20px;
		border: 1px solid var(--border);
		border-radius: var(--radius);
		background: var(--surface);
		color: var(--text);
		/* Not seen when the work is over at once. */
		animation: appear 0s 0.15s both;
	}

	dialog::backdrop {
		background: rgb(0 0 0 / 0.45);
		animation: appear 0s 0.15s both;
	}

	@keyframes appear {
		from {
			opacity: 0;
		}
	}

	p {
		margin: 0 0 12px;
	}

	.bar {
		height: 10px;
		overflow: hidden;
		border-radius: 999px;
		background: var(--subtle);
	}

	.bar span {
		display: block;
		height: 100%;
		background: var(--accent);
		transform-origin: left;
	}

	/* Moved by `transform`, which goes on also while the page is busy. */
	.unknown span {
		width: 40%;
		animation: slide 1.2s ease-in-out infinite alternate;
	}

	@keyframes slide {
		to {
			transform: translateX(150%);
		}
	}
</style>
