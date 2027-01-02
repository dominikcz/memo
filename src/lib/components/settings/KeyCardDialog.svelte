<!-- Shows a key card: a new one, which is used once it is put away, or one from before. -->
<script lang="ts">
	import Check from '@lucide/svelte/icons/check';
	import Copy from '@lucide/svelte/icons/copy';
	import FileDown from '@lucide/svelte/icons/file-down';
	import ImageDown from '@lucide/svelte/icons/image-down';
	import Printer from '@lucide/svelte/icons/printer';
	import { onDestroy } from 'svelte';
	import type { Attachment } from 'svelte/attachments';
	import { fade } from 'svelte/transition';
	import { printedCode } from '../../domain/key-code.ts';
	import { m } from '../../paraglide/messages.js';
	import { platform } from '../../platform/registry.ts';
	import { keyCard, keyCardPicture, printKeyCard, svgUrl, writeKeyCard } from '../key-card.ts';
	import Logo from '../Logo.svelte';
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
	type Work = 'print' | 'picture' | 'text' | 'copy';

	/** The card is on screen, or it is known that it cannot be. */
	let ready = $state(false);
	let working = $state<Work | null>(null);
	/** What has just succeeded, marked for a moment. */
	let succeeded = $state<Work | null>(null);
	let done = $state('');
	/** Printed, saved or copied at least once, as far as anyone can tell. */
	let taken = $state(false);
	let problem = $state('');
	const busy = $derived(!ready || working !== null);
	let timers: ReturnType<typeof setTimeout>[] = [];

	const stopTimers = () => timers.forEach(clearTimeout);

	onDestroy(stopTimers);

	/** Reported here, because messages of the app are behind the dialog. */
	async function report(what: Work, work: () => Promise<string>, failed: string) {
		problem = '';
		succeeded = null;
		stopTimers();
		working = what;
		try {
			done = await work();
			taken = true;
			succeeded = what;
			// The mark on the button goes first, the words a moment later.
			timers = [setTimeout(() => (succeeded = null), 2000), setTimeout(() => (done = ''), 5000)];
		} catch (error) {
			console.error(failed, error);
			done = '';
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
				return texts.fileSaved(file.name);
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

{#snippet mark(what: Work, Plain: typeof Copy, size: number)}
	{#if working === what}
		<Spinner {size} />
	{:else if succeeded === what}
		<span class="check"><Check {size} strokeWidth={3} /></span>
	{:else}
		<Plain {size} />
	{/if}
{/snippet}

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
		{:then { qr, number }}
			<img src={svgUrl(qr)} alt={m['key_card.picture']()} onload={() => (ready = true)} />
			<p class="caption"><Logo /> {m['key_card.name']({ number })}</p>
		{:catch}
			<p class="code" {@attach () => void (ready = true)}>{printedCode(code)}</p>
		{/await}
	</div>
	<button
		type="button"
		class={['button', 'print', { primary: !onkeep || !taken }]}
		disabled={busy}
		onclick={print}
	>
		{@render mark('print', Printer, 18)}
		{m['key_card.print']()}
	</button>
	<p class="heading" id="{id}-export">{m['key_card.export']()}</p>
	<div class="tiles" role="group" aria-labelledby="{id}-export">
		<button
			type="button"
			class={['button', 'tile', { succeeded: succeeded === 'picture' }]}
			disabled={busy}
			onclick={() => save('picture', keyCardPicture)}
		>
			{@render mark('picture', ImageDown, 24)}
			{m['key_card.save']()}
		</button>
		<button
			type="button"
			class={['button', 'tile', { succeeded: succeeded === 'text' }]}
			disabled={busy}
			onclick={() => save('text', writeKeyCard)}
		>
			{@render mark('text', FileDown, 24)}
			{m['key_card.save_text']()}
		</button>
		<button
			type="button"
			class={['button', 'tile', { succeeded: succeeded === 'copy' }]}
			disabled={busy}
			onclick={copyCode}
		>
			{@render mark('copy', Copy, 24)}
			{m['key_card.copy']()}
		</button>
	</div>
	<!-- Its room is there from the start, so that a message moves nothing. -->
	<div class="status">
		<p role="status">
			{#if done}
				{#key done}<span transition:fade={{ duration: 300 }}>{done}</span>{/key}
			{/if}
		</p>
		{#if problem}
			<p class="problem appear" role="alert">{problem}</p>
		{/if}
	</div>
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
		--success: light-dark(#1a7f37, #4ac26b);
		width: min(30rem, calc(100vw - 24px));
		max-height: calc(100dvh - 16px);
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
		/* What is left by the texts and buttons, so that the last of them stays in sight. */
		--code-size: clamp(140px, 100dvh - 39rem, 240px);
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: 8px;
		height: calc(var(--code-size) + 40px);
		margin-bottom: 14px;
	}

	img {
		width: var(--code-size);
		height: var(--code-size);
		border: 1px solid var(--border);
		border-radius: 8px;
	}

	.caption {
		--logo-size: 24px;
		display: flex;
		align-items: center;
		gap: 8px;
		margin: 0;
		font-weight: 600;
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

	.button {
		/* Work that is over at once does not make the buttons blink. */
		transition:
			opacity 0.2s 0.15s,
			background-color 0.3s,
			border-color 0.3s;
	}

	.print {
		width: 100%;
		padding-block: 10px;
		font-weight: 600;
	}

	/* A line of words between two rules. */
	.heading {
		display: flex;
		align-items: center;
		gap: 10px;
		margin: 14px 0 0;
		color: var(--muted);
		font-size: 0.875rem;
	}

	.heading::before,
	.heading::after {
		content: '';
		flex: 1;
		border-top: 1px solid var(--border);
	}

	.tiles {
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		gap: 8px;
		margin-top: 8px;
	}

	.tile {
		flex-direction: column;
		min-height: 72px;
		padding: 10px 4px;
	}

	.tile.succeeded {
		border-color: var(--success);
		background: color-mix(in srgb, var(--success) 16%, var(--surface));
	}

	.check {
		display: inline-flex;
		animation: pop 0.35s ease-out;
	}

	.tile .check {
		color: var(--success);
	}

	.status {
		min-height: 3rem;
		margin: 8px 0 0;
		font-size: 0.875rem;
		text-align: center;
	}

	.status p {
		display: grid;
		margin: 0;
		color: var(--muted);
	}

	/* The message that goes and the one that comes share the place. */
	.status span {
		grid-area: 1 / 1;
	}

	.status .problem {
		color: var(--danger);
	}

	.appear {
		animation: appear 0.3s ease-out;
	}

	@keyframes pop {
		from {
			transform: scale(0.3);
			opacity: 0;
		}

		60% {
			transform: scale(1.35);
		}
	}

	@keyframes appear {
		from {
			opacity: 0;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.check,
		.appear {
			animation: none;
		}
	}

	.actions {
		display: flex;
		flex-wrap: wrap;
		justify-content: flex-end;
		gap: 8px;
		margin-top: 8px;
	}
</style>
