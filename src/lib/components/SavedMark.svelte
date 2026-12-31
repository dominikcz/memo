<!-- Tells that a change has been stored: a check is drawn, then everything fades away. -->
<script lang="ts">
	import Check from '@lucide/svelte/icons/check';
	import { m } from '../paraglide/messages.js';

	let { ondone }: { ondone: () => void } = $props();
</script>

<span
	class="saved"
	role="status"
	onanimationend={(event) => event.target === event.currentTarget && ondone()}
>
	<Check size={18} strokeWidth={3} />
	{m['common.saved']()}
</span>

<style>
	.saved {
		display: inline-flex;
		align-items: center;
		gap: 4px;
		color: var(--accent);
		font-size: 0.85rem;
		font-weight: 600;
		white-space: nowrap;
		animation: show 2.4s ease forwards;
	}

	.saved :global(path) {
		stroke-dasharray: 24;
		animation: draw 0.45s 0.15s ease-out backwards;
	}

	@keyframes show {
		0% {
			opacity: 0;
			scale: 0.6;
		}
		10% {
			opacity: 1;
			scale: 1.15;
		}
		16% {
			scale: 1;
		}
		75% {
			opacity: 1;
		}
		100% {
			opacity: 0;
		}
	}

	@keyframes draw {
		from {
			stroke-dashoffset: 24;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.saved,
		.saved :global(path) {
			scale: 1 !important;
			animation-timing-function: step-end;
		}
	}
</style>
