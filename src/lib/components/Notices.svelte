<!-- Where the messages of `notices` appear: dark on a light screen and the other way round. -->
<script lang="ts">
	import CircleAlert from '@lucide/svelte/icons/circle-alert';
	import CircleCheck from '@lucide/svelte/icons/circle-check';
	import Info from '@lucide/svelte/icons/info';
	import X from '@lucide/svelte/icons/x';
	import { Toaster } from 'svelte-sonner';
	import { m } from '../paraglide/messages.js';
	import { UNDO_TIME } from '../state/notices.svelte.ts';
</script>

<div class="notices" style:--undo-time="{UNDO_TIME}ms">
	<Toaster
		position="bottom-center"
		expand
		visibleToasts={4}
		gap={10}
		offset={{ bottom: 'max(20px, var(--dictation-space, 0px))' }}
		mobileOffset={{
			left: 12,
			right: 12,
			bottom: 'calc(max(88px, var(--dictation-space, 0px)) + env(safe-area-inset-bottom))'
		}}
		closeButton
		closeButtonAriaLabel={m['app.dismiss']()}
		containerAriaLabel={m['app.messages']()}
		toastOptions={{
			unstyled: true,
			classes: {
				toast: 'notice',
				success: 'notice-timed',
				error: 'notice-error',
				actionButton: 'notice-undo',
				cancelButton: 'notice-refuse',
				closeButton: 'notice-close'
			}
		}}
	>
		{#snippet successIcon()}<CircleCheck size={24} />{/snippet}
		{#snippet infoIcon()}<Info size={24} />{/snippet}
		{#snippet errorIcon()}<CircleAlert size={24} />{/snippet}
		{#snippet closeIcon()}<X size={18} />{/snippet}
	</Toaster>
</div>

<style>
	.notices :global {
		[data-sonner-toaster] {
			/* The component sets its width inline. */
			--width: min(30rem, calc(100vw - 24px)) !important;
			font-family: var(--font);
		}

		.notice {
			--notice-accent: light-dark(var(--accent-on-dark, #9db2ff), var(--accent-on-light, #2f52c4));
			display: flex;
			align-items: center;
			gap: 12px;
			width: var(--width);
			padding: 14px 10px 16px 16px;
			border-radius: 14px;
			background-color: var(--text);
			color: var(--bg);
			box-shadow: 0 10px 32px rgb(0 0 0 / 0.4);
			font-weight: 500;
			line-height: 1.35;
		}

		/* The strip at the bottom shows how much time is left to undo. */
		.notice-timed {
			background-image: linear-gradient(var(--notice-accent), var(--notice-accent));
			background-repeat: no-repeat;
			background-position: left bottom;
			background-size: 100% 5px;
			animation: notice-countdown var(--undo-time) linear forwards;
		}

		/* The messages stop disappearing while the pointer is over them. */
		[data-sonner-toaster]:hover .notice-timed {
			animation-play-state: paused;
		}

		.notice-error {
			--notice-accent: currentcolor;
			background-color: var(--danger);
			color: light-dark(#ffffff, #101114);
		}

		.notice [data-icon] {
			display: flex;
			flex: none;
			color: var(--notice-accent);
		}

		.notice [data-content] {
			flex: 1;
			min-width: 0;
			overflow-wrap: anywhere;
		}

		.notice-undo {
			flex: none;
			padding: 9px 18px;
			border: 0;
			border-radius: 8px;
			background: var(--notice-accent);
			color: var(--text);
			font-weight: 700;
			letter-spacing: 0.04em;
			text-transform: uppercase;
			cursor: pointer;
		}

		/* With two buttons, these get a line of their own. */
		.notice:has(.notice-refuse) {
			flex-wrap: wrap;

			[data-content] {
				flex-basis: calc(100% - 78px);
			}

			button {
				order: 2;
			}

			.notice-close {
				order: 1;
			}
		}

		.notice-refuse {
			margin-left: auto;
			padding: 9px 12px;
			border: 0;
			border-radius: 8px;
			background: none;
			color: inherit;
			cursor: pointer;
		}

		.notice-close {
			display: flex;
			order: 1;
			flex: none;
			padding: 6px;
			border: 0;
			border-radius: 6px;
			background: none;
			color: inherit;
			opacity: 0.7;
			cursor: pointer;
		}

		.notice-close:hover {
			opacity: 1;
		}

		.notice :focus-visible {
			outline: 2px solid currentcolor;
			outline-offset: 2px;
		}
	}

	@keyframes -global-notice-countdown {
		to {
			background-size: 0 5px;
		}
	}
</style>
