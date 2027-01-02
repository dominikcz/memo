<!--
	The warning before a key card with backups gives way to another. It asks for the number of the
	card, so that nobody agrees to it in passing.
-->
<script lang="ts">
	import Printer from '@lucide/svelte/icons/printer';
	import TriangleAlert from '@lucide/svelte/icons/triangle-alert';
	import type { Attachment } from 'svelte/attachments';
	import { tidyCode } from '../../domain/key-code.ts';
	import { m } from '../../paraglide/messages.js';
	import { printKeyCard } from '../key-card.ts';
	import Spinner from '../Spinner.svelte';

	interface Props {
		code: string;
		/** The number of the card in use. */
		number: string;
		/** The number of the card to come, `null` for one that is yet to be made. */
		next: string | null;
		onagree: () => void;
		onclose: () => void;
	}

	let { code, number, next, onagree, onclose }: Props = $props();

	const id = $props.id();
	let typed = $state('');
	let problem = $state('');
	let printing = $state(false);
	const agreed = $derived(tidyCode(typed) === tidyCode(number));

	async function print() {
		problem = '';
		printing = true;
		try {
			await printKeyCard(code);
		} catch (error) {
			console.error('Failed to print the key card', error);
			problem = m['errors.print']();
		}
		printing = false;
	}

	function submit(event: SubmitEvent) {
		event.preventDefault();
		if (agreed && !printing) onagree();
	}

	const openModal: Attachment<HTMLDialogElement> = (dialog) => {
		dialog.showModal();
		dialog.querySelector<HTMLButtonElement>('.decline')?.focus();
		return () => dialog.close();
	};
</script>

<dialog
	role="alertdialog"
	aria-labelledby="{id}-title"
	aria-describedby="{id}-text"
	{@attach openModal}
	oncancel={onclose}
>
	<h2 id="{id}-title">
		<TriangleAlert size={40} />
		{m['key_card.replace_title']()}
	</h2>
	<form onsubmit={submit}>
		<div id="{id}-text">
			<p class="warning">{m['key_card.replace_warning']()}</p>
			<p>{m['key_card.replace_text']({ number })}</p>
			<p class="muted">{m['key_card.replace_kept']()}</p>
			{#if next}
				<p>{m['key_card.replace_next']({ number: next })}</p>
			{/if}
		</div>
		<button type="button" class="button print" disabled={printing} onclick={print}>
			{#if printing}<Spinner size={18} />{:else}<Printer size={18} />{/if}
			{m['key_card.print_old']()}
		</button>
		{#if problem}
			<p class="problem" role="alert">{problem}</p>
		{/if}
		<label for="{id}-number">{m['key_card.replace_type']({ number })}</label>
		<input
			id="{id}-number"
			type="text"
			autocomplete="off"
			autocapitalize="characters"
			spellcheck="false"
			bind:value={typed}
		/>
		<div class="actions">
			<button type="button" class="button decline" disabled={printing} onclick={onclose}>
				{m['common.cancel']()}
			</button>
			<button type="submit" class="button agree" disabled={!agreed || printing}>
				{next ? m['key_card.change']() : m['key_card.replace']()}
			</button>
		</div>
	</form>
</dialog>

<style>
	dialog {
		width: min(30rem, calc(100vw - 24px));
		padding: 0;
		border: 2px solid var(--danger);
		border-radius: var(--radius);
		background: var(--surface);
		color: var(--text);
	}

	dialog::backdrop {
		background: rgb(0 0 0 / 0.6);
	}

	h2 {
		display: flex;
		align-items: center;
		gap: 14px;
		margin: 0;
		padding: 16px 20px;
		background: var(--danger);
		color: light-dark(#ffffff, #101114);
		font-size: 1.15rem;
		line-height: 1.3;
	}

	h2 :global(svg) {
		flex: none;
	}

	form {
		padding: 18px 20px 20px;
	}

	p {
		margin: 0 0 12px;
	}

	.warning {
		color: var(--danger);
		font-size: 1.05rem;
		font-weight: 700;
	}

	.problem {
		margin-top: 10px;
		color: var(--danger);
	}

	.print {
		width: 100%;
		padding-block: 10px;
		font-weight: 600;
	}

	label {
		display: block;
		margin: 18px 0 6px;
	}

	input {
		width: 100%;
		font-family: ui-monospace, 'Cascadia Code', Consolas, monospace;
		text-transform: uppercase;
	}

	.actions {
		display: flex;
		flex-wrap: wrap;
		justify-content: flex-end;
		gap: 8px;
		margin-top: 18px;
	}

	.agree {
		border-color: var(--danger);
		background: var(--danger);
		color: light-dark(#ffffff, #101114);
	}
</style>
