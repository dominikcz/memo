<!-- Shows the question of `dialogs.ask`. -->
<script lang="ts">
	import type { Attachment } from 'svelte/attachments';
	import { m } from '../paraglide/messages.js';
	import { dialogs } from '../state/dialogs.svelte.ts';

	const id = $props.id();

	const openModal =
		(danger: boolean): Attachment<HTMLDialogElement> =>
		(dialog) => {
			dialog.showModal();
			dialog.querySelector<HTMLButtonElement>(danger ? '.decline' : '.agree')?.focus();
			return () => dialog.close();
		};
</script>

{#each dialogs.current ? [dialogs.current] : [] as question (question)}
	<dialog
		role="alertdialog"
		aria-labelledby="{id}-title"
		aria-describedby={question.message ? `${id}-message` : undefined}
		{@attach openModal(!!question.danger)}
		onclose={() => question.answer(false)}
	>
		<h2 id="{id}-title">{question.title}</h2>
		{#if question.message}
			<p id="{id}-message">{question.message}</p>
		{/if}
		<div class="actions">
			<button type="button" class="button decline" onclick={() => question.answer(false)}>
				{question.cancel ?? m['common.cancel']()}
			</button>
			<button
				type="button"
				class={['button', 'primary', 'agree', { destructive: question.danger }]}
				onclick={() => question.answer(true)}
			>
				{question.confirm}
			</button>
		</div>
	</dialog>
{/each}

<style>
	dialog {
		width: min(26rem, calc(100vw - 32px));
		padding: 20px;
		border: 1px solid var(--border);
		border-radius: var(--radius);
		background: var(--surface);
		color: var(--text);
		overflow-wrap: anywhere;
	}

	dialog::backdrop {
		background: rgb(0 0 0 / 0.45);
	}

	h2 {
		margin: 0 0 10px;
		font-size: 1.05rem;
	}

	p {
		margin: 0;
	}

	.actions {
		display: flex;
		flex-wrap: wrap;
		justify-content: flex-end;
		gap: 8px;
		margin-top: 18px;
	}

	.button.destructive {
		border-color: var(--danger);
		background: var(--danger);
		color: light-dark(#ffffff, #101114);
	}
</style>
