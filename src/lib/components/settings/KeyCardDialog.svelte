<!-- Shows a key card: a new one, which is used once it is put away, or one from before. -->
<script lang="ts">
	import Copy from '@lucide/svelte/icons/copy';
	import FileText from '@lucide/svelte/icons/file-text';
	import Image from '@lucide/svelte/icons/image';
	import Printer from '@lucide/svelte/icons/printer';
	import type { Attachment } from 'svelte/attachments';
	import { printedCode } from '../../domain/key-code.ts';
	import { m } from '../../paraglide/messages.js';
	import { platform } from '../../platform/registry.ts';
	import { drawKeyCard, printKeyCard, writeKeyCard } from '../key-card.ts';

	interface Props {
		code: string;
		/** Called when the user has put a new card away; without it, the card is in use already. */
		onkeep?: () => void;
		onclose: () => void;
	}

	let { code, onkeep, onclose }: Props = $props();

	const id = $props.id();
	const picture = $derived(drawKeyCard(code));
	let done = $state('');
	/** Printed, saved or copied at least once, as far as anyone can tell. */
	let taken = $state(false);
	let problem = $state('');

	/** Reported here, because messages of the app are behind the dialog. */
	async function report(work: () => Promise<string>, failed: string) {
		done = problem = '';
		try {
			done = await work();
			taken = true;
		} catch (error) {
			console.error(failed, error);
			problem = failed;
		}
	}

	const print = () =>
		report(async () => {
			await printKeyCard(code);
			return '';
		}, m['errors.print']());

	const save = (making: Promise<File>) =>
		report(async () => {
			const file = await making;
			const { transfer, texts } = platform();
			await transfer.save([file]);
			return texts.filesSaved?.() ?? m['key_card.saved']({ file: file.name });
		}, m['errors.save_files']());

	const copyCode = () =>
		report(async () => {
			const text = printedCode(code);
			await platform().transfer.copy({ html: text, text });
			return m['key_card.copied']();
		}, m['errors.copy']());

	const show =
		(file: File): Attachment<HTMLImageElement> =>
		(image) => {
			const url = URL.createObjectURL(file);
			image.src = url;
			return () => URL.revokeObjectURL(url);
		};

	const openModal: Attachment<HTMLDialogElement> = (dialog) => {
		dialog.showModal();
		return () => dialog.close();
	};
</script>

<dialog
	aria-labelledby="{id}-title"
	aria-describedby="{id}-text"
	{@attach openModal}
	oncancel={onclose}
>
	<h2 id="{id}-title">{onkeep ? m['key_card.new_title']() : m['key_card.title']()}</h2>
	<p id="{id}-text">{m['key_card.explain']()}</p>
	{#await picture then file}
		<img alt={m['key_card.picture']()} {@attach show(file)} />
	{:catch}
		<p class="code">{printedCode(code)}</p>
	{/await}
	<div class="row">
		<button
			type="button"
			class={['button', 'print', { primary: !onkeep || !taken }]}
			onclick={print}
		>
			<Printer size={18} />
			{m['key_card.print']()}
		</button>
		<button type="button" class="chip" onclick={() => save(picture)}>
			<Image size={14} />
			{m['key_card.save']()}
		</button>
		<button type="button" class="chip" onclick={() => save(writeKeyCard(code))}>
			<FileText size={14} />
			{m['key_card.save_text']()}
		</button>
		<button type="button" class="chip" onclick={copyCode}>
			<Copy size={14} />
			{m['key_card.copy']()}
		</button>
	</div>
	<p class="muted" role="status">{done}</p>
	{#if problem}
		<p class="problem" role="alert">{problem}</p>
	{/if}
	<div class="actions">
		{#if onkeep}
			<button type="button" class="button" onclick={onclose}>{m['common.cancel']()}</button>
			<button type="button" class={['button', { primary: taken }]} onclick={onkeep}>
				{m['key_card.keep']()}
			</button>
		{:else}
			<button type="button" class="button" onclick={onclose}>{m['common.close']()}</button>
		{/if}
	</div>
</dialog>

<style>
	dialog {
		width: min(30rem, calc(100vw - 24px));
		padding: 20px;
		border: 1px solid var(--border);
		border-radius: var(--radius);
		background: var(--surface);
		color: var(--text);
	}

	dialog::backdrop {
		background: rgb(0 0 0 / 0.45);
	}

	h2 {
		margin: 0 0 10px;
		font-size: 1.05rem;
	}

	p {
		margin: 0 0 14px;
	}

	img {
		display: block;
		max-width: 100%;
		/* What is left by the texts and buttons, so that the last of them stays in sight. */
		max-height: clamp(180px, 100dvh - 36rem, 560px);
		margin: 0 auto 14px;
		border: 1px solid var(--border);
		border-radius: 8px;
	}

	.code {
		font-family: ui-monospace, 'Cascadia Code', Consolas, monospace;
		overflow-wrap: anywhere;
	}

	.row,
	.actions {
		display: flex;
		flex-wrap: wrap;
		gap: 8px;
	}

	.row {
		justify-content: center;
		margin-bottom: 10px;
	}

	.muted {
		margin: 0;
		font-size: 0.875rem;
		text-align: center;
	}

	.problem {
		margin: 0;
		color: var(--danger);
	}

	.actions {
		justify-content: flex-end;
		margin-top: 16px;
	}

	.print {
		width: 100%;
		padding-block: 10px;
		font-weight: 600;
	}
</style>
