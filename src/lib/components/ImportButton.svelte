<!-- Picks files to import and asks what to make of those whose kind is not certain. -->
<script lang="ts">
	import FileUp from '@lucide/svelte/icons/file-up';
	import type { Snippet } from 'svelte';
	import type { Attachment } from 'svelte/attachments';
	import { NOTE_TYPES, type NoteType } from '../domain/note.ts';
	import { m } from '../paraglide/messages.js';
	import { platform } from '../platform/registry.ts';
	import { cardNumber } from '../storage/encryption.ts';
	import { importFiles, type LockedFile, type Question } from '../state/import.ts';
	import KeyCardReader from './KeyCardReader.svelte';

	/** Text of the button, “Import files” with an icon by default. */
	let { children, buttonClass = 'button' }: { children?: Snippet; buttonClass?: string } = $props();

	let asking = $state.raw<{
		questions: Question[];
		answer: (types: NoteType[] | null) => void;
	} | null>(null);
	let types = $state<NoteType[]>([]);
	let unlocking = $state.raw<{
		locked: LockedFile;
		answer: (code: string | null) => void;
	} | null>(null);
	let busy = $state(false);

	function ask(questions: Question[]) {
		types = questions.map(() => 'note');
		return new Promise<NoteType[] | null>((answer) => (asking = { questions, answer }));
	}

	function answer(result: NoteType[] | null) {
		asking?.answer(result);
		asking = null;
	}

	const askKey = (locked: LockedFile) =>
		new Promise<string | null>((resolve) => {
			const answer = (code: string | null) => {
				unlocking = null;
				resolve(code);
			};
			unlocking = { locked, answer };
		});

	/** What is wrong with a card that was shown, if anything. */
	async function check({ card, opens }: LockedFile, code: string): Promise<string | null> {
		const number = await cardNumber(code);
		if (number !== card) return m['key_card.wrong_card']({ number, needed: card });
		return (await opens(code)) ? null : m['key_card.not_fitting']({ number });
	}

	async function pick() {
		const files = await platform().files.pickAny();
		if (!files.length) return;
		busy = true;
		await importFiles(files, { types: ask, key: askKey });
		busy = false;
	}

	const openModal: Attachment<HTMLDialogElement> = (dialog) => {
		dialog.showModal();
		return () => dialog.close();
	};
</script>

<button type="button" class={buttonClass} disabled={busy} onclick={pick}>
	{#if children}
		{@render children()}
	{:else}
		<FileUp size={16} /> {m['import.button']()}
	{/if}
</button>

{#each unlocking ? [unlocking] : [] as asked (asked)}
	<KeyCardReader
		title={m['key_card.needed']()}
		text={m['key_card.needed_text']({ file: asked.locked.name, number: asked.locked.card })}
		check={(code: string) => check(asked.locked, code)}
		onread={asked.answer}
		onclose={() => asked.answer(null)}
	/>
{/each}

{#if asking}
	<dialog aria-labelledby="import-title" {@attach openModal} oncancel={() => answer(null)}>
		<h2 id="import-title">{m['import.ask_type']()}</h2>
		{#if asking.questions.length > 1}
			<div class="row">
				{#each NOTE_TYPES as type (type)}
					<button type="button" class="button" onclick={() => (types = types.map(() => type))}>
						{m['import.all_as']({ type: m[`notes.type.${type}`]() })}
					</button>
				{/each}
			</div>
		{/if}
		<ul>
			{#each asking.questions as { source, title }, index (source)}
				<li>
					<fieldset>
						<legend>{source}{title && !source.startsWith(title) ? ` — ${title}` : ''}</legend>
						{#each NOTE_TYPES as type (type)}
							<label class="chip">
								<input
									type="radio"
									class="visually-hidden"
									name="kind-{index}"
									value={type}
									bind:group={types[index]}
								/>
								{m[`notes.type.${type}`]()}
							</label>
						{/each}
					</fieldset>
				</li>
			{/each}
		</ul>
		<div class="actions">
			<button type="button" class="button" onclick={() => answer(null)}>
				{m['common.cancel']()}
			</button>
			<button type="button" class="button primary" onclick={() => answer([...types])}>
				{m['import.confirm']()}
			</button>
		</div>
	</dialog>
{/if}

<style>
	dialog {
		width: min(32rem, calc(100vw - 32px));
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
		margin: 0 0 14px;
		font-size: 1.05rem;
	}

	ul {
		margin: 0;
		padding: 0;
		list-style: none;
	}

	fieldset {
		display: flex;
		flex-wrap: wrap;
		gap: 6px;
		margin: 0 0 12px;
		padding: 0;
		border: 0;
		min-width: 0;
	}

	legend {
		margin-bottom: 6px;
		overflow-wrap: anywhere;
	}

	.row,
	.actions {
		display: flex;
		flex-wrap: wrap;
		gap: 8px;
	}

	.row {
		margin-bottom: 14px;
	}

	.actions {
		justify-content: flex-end;
	}
</style>
