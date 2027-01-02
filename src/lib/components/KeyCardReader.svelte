<!-- Takes the code of a key card from the camera, a file or, when nothing else works, the keyboard. -->
<script lang="ts">
	import Camera from '@lucide/svelte/icons/camera';
	import FileUp from '@lucide/svelte/icons/file-up';
	import Scan from '@lucide/svelte/icons/scan';
	import type { Attachment } from 'svelte/attachments';
	import { readCode } from '../domain/key-code.ts';
	import { m } from '../paraglide/messages.js';
	import { platform } from '../platform/registry.ts';
	import CodeFields from './CodeFields.svelte';
	import { findCode, findCodeInFile } from './key-card.ts';
	import Spinner from './Spinner.svelte';

	interface Props {
		title: string;
		text: string;
		/** What is wrong with the card, `null` when it will do. */
		check?: (code: string) => Promise<string | null>;
		onread: (code: string) => void;
		onclose: () => void;
	}

	let { title, text, check, onread, onclose }: Props = $props();

	const id = $props.id();
	const { capture, files } = platform();

	let typing = $state(false);
	let typed = $state('');
	let problem = $state('');
	let stream = $state.raw<MediaStream | null>(null);
	/** A file is being searched for the code. */
	let reading = $state(false);
	/** The card has been read and is the right one. */
	let found = $state(false);
	/** Answered or gone; what a camera or a file brings after that comes too late. */
	let finished = false;

	function finish(code: string | null) {
		if (finished) return;
		finished = true;
		if (code) onread(code);
		else onclose();
	}

	/** Tells whether the card was the right one; `pause` leaves time to see that it was. */
	async function accept(code: string, pause = 0): Promise<boolean> {
		const wrong = (await check?.(code)) ?? null;
		if (wrong !== null) {
			problem = wrong;
			return false;
		}
		found = true;
		if (pause) await new Promise((resolve) => setTimeout(resolve, pause));
		finish(code);
		return true;
	}

	async function readFile(file: File) {
		problem = '';
		stopCamera();
		reading = true;
		try {
			// Searching a large photo holds the page up, so the spinner has to be there first.
			await new Promise((resolve) => setTimeout(resolve, 30));
			const code = await findCodeInFile(file);
			if (code) await accept(code);
			else problem = m['key_card.not_in_file']({ file: file.name });
		} catch (error) {
			problem = error instanceof Error ? error.message : String(error);
		}
		reading = false;
	}

	async function chooseFile() {
		const [file] = await files.pickAny();
		if (file) await readFile(file);
	}

	async function take(event: Event, data: DataTransfer | null) {
		if (!data) return;
		const text = data.getData('text/plain');
		// Files are for the whole dialog, but text pasted into the boxes is theirs.
		if (!data.files.length && event.target instanceof HTMLInputElement) return;
		event.preventDefault();
		if (data.files.length) return readFile(data.files[0]);
		const code = readCode(text);
		if (code) await accept(code);
		else problem = m['key_card.not_pasted']();
	}

	async function useTyped(event: SubmitEvent) {
		event.preventDefault();
		const code = readCode(typed);
		if (code) await accept(code);
		else problem = m['key_card.wrong_code']();
	}

	async function startCamera() {
		problem = '';
		try {
			const opened = await capture.open('photo', 'environment');
			if (finished) capture.close(opened);
			else stream = opened;
		} catch (error) {
			problem = capture.describeError(error, 'photo');
		}
	}

	function stopCamera() {
		if (stream) capture.close(stream);
		stream = null;
	}

	const watch: Attachment<HTMLVideoElement> = (video) => {
		video.srcObject = stream;
		let watching = true;
		const look = async () => {
			while (watching) {
				const code = await findCode(video);
				if (watching && code && (await accept(code, 500))) return;
				await new Promise((resolve) => setTimeout(resolve, 200));
			}
		};
		look().catch((error: unknown) => {
			problem = error instanceof Error ? error.message : String(error);
		});
		return () => (watching = false);
	};

	const openModal: Attachment<HTMLDialogElement> = (dialog) => {
		dialog.showModal();
		return () => {
			finished = true;
			stopCamera();
			dialog.close();
		};
	};
</script>

<svelte:document onpaste={(event: ClipboardEvent) => take(event, event.clipboardData)} />

<dialog
	aria-labelledby="{id}-title"
	aria-describedby="{id}-text"
	ondragover={(event) => event.preventDefault()}
	ondrop={(event) => take(event, event.dataTransfer)}
	{@attach openModal}
	onclose={() => finish(null)}
>
	<h2 id="{id}-title">{title}</h2>
	<p id="{id}-text">{text}</p>

	{#if stream}
		<div class={['scanner', { found }]}>
			<video autoplay muted playsinline aria-label={m['recorder.camera_preview']()} {@attach watch}
			></video>
			<Scan class="sight" size="100%" strokeWidth={4} aria-hidden="true" />
		</div>
		<p class="muted hint centered" role="status">{m['key_card.hold_still']()}</p>
	{/if}

	<div class="ways">
		{#if capture.supported() && !stream}
			<button type="button" class="button primary" disabled={reading} onclick={startCamera}>
				<Camera size={16} />
				{m['key_card.scan']()}
			</button>
		{/if}
		<button type="button" class="button" disabled={reading} onclick={chooseFile}>
			<FileUp size={16} />
			{m['key_card.choose_file']()}
		</button>
	</div>
	<p class="muted hint">{m['key_card.file_hint']()}</p>

	{#if reading}
		<p class="reading" role="status"><Spinner size={20} /> {m['key_card.reading']()}</p>
	{/if}
	{#if problem}
		<p class="problem" role="alert">{problem}</p>
	{/if}

	<form onsubmit={useTyped}>
		{#if typing}
			<p class="muted hint">{m['key_card.type_hint']()}</p>
			<CodeFields bind:value={typed} />
		{:else}
			<button type="button" class="by-hand" onclick={() => (typing = true)}>
				{m['key_card.type_by_hand']()}
			</button>
		{/if}
		<div class="actions">
			<button type="button" class="button" onclick={() => finish(null)}>
				{m['common.cancel']()}
			</button>
			{#if typing}
				<button type="submit" class="button primary" disabled={!typed}>
					{m['key_card.use_code']()}
				</button>
			{/if}
		</div>
	</form>
</dialog>

<style>
	dialog {
		width: min(32rem, calc(100vw - 24px));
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
		margin: 0 0 14px;
	}

	/* Square like the code it looks for, with a sight to aim with. */
	.scanner {
		position: relative;
		width: min(100%, 45vh);
		aspect-ratio: 1;
		margin: 0 auto 8px;
		overflow: hidden;
		border-radius: 12px;
		background: #000;
	}

	video {
		display: block;
		width: 100%;
		height: 100%;
		object-fit: cover;
	}

	/* The icon stretched over the picture, with lines that stay as thin as given. */
	.scanner :global(.sight) {
		position: absolute;
		inset: 0;
		color: #ffffff;
		/* Seen also against something bright. */
		filter: drop-shadow(0 0 2px rgb(0 0 0 / 0.6));
	}

	.scanner :global(.sight path) {
		vector-effect: non-scaling-stroke;
	}

	.scanner.found :global(.sight) {
		color: #30d158;
	}

	.centered {
		text-align: center;
	}

	.reading {
		display: flex;
		align-items: center;
		gap: 10px;
	}

	.ways {
		display: grid;
		gap: 8px;
		margin-bottom: 8px;
	}

	.hint {
		font-size: 0.875rem;
	}

	.by-hand {
		padding: 4px 0;
		border: 0;
		background: none;
		color: var(--muted);
		font-size: 0.875rem;
		text-decoration: underline;
		cursor: pointer;
	}

	.problem {
		color: var(--danger);
	}

	.actions {
		display: flex;
		flex-wrap: wrap;
		justify-content: flex-end;
		gap: 8px;
		margin-top: 18px;
	}
</style>
