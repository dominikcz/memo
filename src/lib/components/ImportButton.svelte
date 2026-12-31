<!-- Picks files to import and asks what to make of those whose kind is not certain. -->
<script lang="ts">
	import FileUp from '@lucide/svelte/icons/file-up';
	import type { Snippet } from 'svelte';
	import type { Attachment } from 'svelte/attachments';
	import { NOTE_TYPE_LABELS, NOTE_TYPES, type NoteType } from '../domain/note.ts';
	import { importFiles, type Question } from '../state/import.ts';

	/** Text of the button, “Import files” with an icon by default. */
	let { children, buttonClass = 'button' }: { children?: Snippet; buttonClass?: string } = $props();

	let asking = $state.raw<{
		questions: Question[];
		answer: (types: NoteType[] | null) => void;
	} | null>(null);
	let types = $state<NoteType[]>([]);
	let busy = $state(false);
	let input: HTMLInputElement;

	function ask(questions: Question[]) {
		types = questions.map(() => 'note');
		return new Promise<NoteType[] | null>((answer) => (asking = { questions, answer }));
	}

	function answer(result: NoteType[] | null) {
		asking?.answer(result);
		asking = null;
	}

	async function onchange() {
		const files = [...(input.files ?? [])];
		// Choosing the same files again has to count as a change.
		input.value = '';
		if (!files.length) return;
		busy = true;
		await importFiles(files, ask);
		busy = false;
	}

	const openModal: Attachment<HTMLDialogElement> = (dialog) => {
		dialog.showModal();
		return () => dialog.close();
	};
</script>

<input bind:this={input} type="file" multiple hidden aria-label="Files to import" {onchange} />
<button type="button" class={buttonClass} disabled={busy} onclick={() => input.click()}>
	{#if children}
		{@render children()}
	{:else}
		<FileUp size={16} /> Import files
	{/if}
</button>

{#if asking}
	<dialog aria-labelledby="import-title" {@attach openModal} oncancel={() => answer(null)}>
		<h2 id="import-title">What should these become?</h2>
		{#if asking.questions.length > 1}
			<div class="row">
				{#each NOTE_TYPES as type (type)}
					<button type="button" class="button" onclick={() => (types = types.map(() => type))}>
						All: {NOTE_TYPE_LABELS[type]}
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
								{NOTE_TYPE_LABELS[type]}
							</label>
						{/each}
					</fieldset>
				</li>
			{/each}
		</ul>
		<div class="actions">
			<button type="button" class="button" onclick={() => answer(null)}>Cancel</button>
			<button type="button" class="button primary" onclick={() => answer([...types])}>
				Import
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
