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
	import { keyCard, keyCardPicture, printKeyCard, svgUrl, writeKeyCard } from '../key-card.ts';
	import Spinner from '../Spinner.svelte';

	interface Props {
		code: string;
		/** Called when the user has put a new card away; without it, the card is in use already. */
		onkeep?: () => void;
		onclose: () => void;
	}

	let { code, onkeep, onclose }: Props = $props();

	const id = $props.id();
	const card = $derived(keyCard(code));
	/** The card is on screen, or it is known that it cannot be. */
	let ready = $state(false);
	let working = $state<'print' | 'picture' | 'text' | 'copy' | null>(null);
	let done = $state('');
	/** Printed, saved or copied at least once, as far as anyone can tell. */
	let taken = $state(false);
	let problem = $state('');
	const busy = $derived(!ready || working !== null);

	/** Reported here, because messages of the app are behind the dialog. */
	async function report(
		what: NonNullable<typeof working>,
		work: () => Promise<string>,
		failed: string
	) {
		done = problem = '';
		working = what;
		try {
			done = await work();
			taken = true;
		} catch (error) {
			console.error(failed, error);
			problem = failed;
		}
		working = null;
	}

	const print = () =>
		report(
			'print',
			async () => {
				await printKeyCard(code);
				return '';
			},
			m['errors.print']()
		);

	const save = (what: 'picture' | 'text', make: (code: string) => Promise<File>) =>
		report(
			what,
			async () => {
				const file = await make(code);
				const { transfer, texts } = platform();
				await transfer.save([file]);
				return texts.filesSaved?.() ?? m['key_card.saved']({ file: file.name });
			},
			m['errors.save_files']()
		);

	const copyCode = () =>
		report(
			'copy',
			async () => {
				const text = printedCode(code);
				await platform().transfer.copy({ html: text, text });
				return m['key_card.copied']();
			},
			m['errors.copy']()
		);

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
	<div class="preview">
		{#await card}
			<p class="preparing" role="status"><Spinner size={32} /> {m['key_card.preparing']()}</p>
		{:then { svg }}
			<img src={svgUrl(svg)} alt={m['key_card.picture']()} onload={() => (ready = true)} />
		{:catch}
			<p class="code" {@attach () => void (ready = true)}>{printedCode(code)}</p>
		{/await}
	</div>
	<div class="row">
		<button
			type="button"
			class={['button', 'print', { primary: !onkeep || !taken }]}
			disabled={busy}
			onclick={print}
		>
			{#if working === 'print'}<Spinner size={18} />{:else}<Printer size={18} />{/if}
			{m['key_card.print']()}
		</button>
		<button
			type="button"
			class="chip"
			disabled={busy}
			onclick={() => save('picture', keyCardPicture)}
		>
			{#if working === 'picture'}<Spinner size={14} />{:else}<Image size={14} />{/if}
			{m['key_card.save']()}
		</button>
		<button type="button" class="chip" disabled={busy} onclick={() => save('text', writeKeyCard)}>
			{#if working === 'text'}<Spinner size={14} />{:else}<FileText size={14} />{/if}
			{m['key_card.save_text']()}
		</button>
		<button type="button" class="chip" disabled={busy} onclick={copyCode}>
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
			<button type="button" class="button" disabled={working !== null} onclick={onclose}>
				{m['common.cancel']()}
			</button>
			<button type="button" class={['button', { primary: taken }]} disabled={busy} onclick={onkeep}>
				{m['key_card.keep']()}
			</button>
		{:else}
			<button type="button" class="button" disabled={working !== null} onclick={onclose}>
				{m['common.close']()}
			</button>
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

	/* Its room is kept while the card is being drawn, so that nothing jumps. */
	.preview {
		display: grid;
		place-items: center;
		/* What is left by the texts and buttons, so that the last of them stays in sight. */
		height: clamp(180px, 100dvh - 36rem, 560px);
		margin-bottom: 14px;
	}

	img {
		display: block;
		max-width: 100%;
		max-height: 100%;
		min-height: 0;
		border: 1px solid var(--border);
		border-radius: 8px;
	}

	.preparing {
		display: flex;
		align-items: center;
		gap: 10px;
		margin: 0;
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
