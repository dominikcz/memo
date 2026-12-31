<!-- Gives one or more labels to several notes at once. -->
<script lang="ts">
	import type { Attachment } from 'svelte/attachments';
	import { SvelteSet } from 'svelte/reactivity';
	import { m } from '../paraglide/messages.js';

	interface Props {
		/** Labels already in use. */
		labels: string[];
		count: number;
		onapply: (labels: string[]) => void;
		onclose: () => void;
	}

	let { labels, count, onapply, onclose }: Props = $props();

	const chosen = new SvelteSet<string>();
	let added = $state<string[]>([]);
	let newLabel = $state('');

	const options = $derived([...new Set([...labels, ...added])]);

	const openModal: Attachment<HTMLDialogElement> = (dialog) => {
		dialog.showModal();
		return () => dialog.close();
	};

	function add() {
		const label = newLabel.trim();
		if (label) {
			added.push(label);
			chosen.add(label);
		}
		newLabel = '';
	}

	function toggle(label: string) {
		if (chosen.has(label)) chosen.delete(label);
		else chosen.add(label);
	}

	function apply() {
		add();
		onapply([...chosen]);
	}
</script>

<dialog aria-labelledby="label-dialog-title" {@attach openModal} {onclose}>
	<h2 id="label-dialog-title">{m['selection.labels_title']({ count })}</h2>
	{#if options.length}
		<div class="row">
			{#each options as label (label)}
				<button
					type="button"
					class="chip"
					aria-pressed={chosen.has(label)}
					onclick={() => toggle(label)}
				>
					{label}
				</button>
			{/each}
		</div>
	{/if}
	<div class="row">
		<input
			type="text"
			placeholder={m['common.new_label']()}
			aria-label={m['common.new_label']()}
			maxlength="40"
			bind:value={newLabel}
			onkeydown={(event) => {
				if (event.key === 'Enter') {
					event.preventDefault();
					add();
				}
			}}
		/>
		<button type="button" class="button" onclick={add}>{m['common.add']()}</button>
	</div>
	<div class="actions">
		<button type="button" class="button" onclick={onclose}>{m['common.cancel']()}</button>
		<button
			type="button"
			class="button primary"
			disabled={!chosen.size && !newLabel.trim()}
			onclick={apply}
		>
			{m['common.apply']()}
		</button>
	</div>
</dialog>

<style>
	dialog {
		width: min(28rem, calc(100vw - 32px));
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

	.row {
		display: flex;
		flex-wrap: wrap;
		gap: 6px;
		margin-bottom: 12px;
	}

	input {
		flex: 1;
		min-width: 0;
	}

	.actions {
		display: flex;
		justify-content: flex-end;
		gap: 8px;
	}
</style>
