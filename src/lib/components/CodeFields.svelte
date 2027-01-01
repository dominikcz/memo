<!-- Boxes for the groups of the code on a key card, in the same lines as on the card. -->
<script lang="ts">
	import { GROUP, GROUPS, tidyCode } from '../domain/key-code.ts';
	import { m } from '../paraglide/messages.js';
	import { CARD_COLUMNS } from './key-card.ts';

	let { value = $bindable() }: { value: string } = $props();

	const groups = $state<string[]>(Array.from({ length: GROUPS }, () => ''));
	let fields: HTMLInputElement[] = [];

	/** What does not fit in a box goes on to the next ones, so the whole code can be pasted. */
	function write(index: number) {
		let rest = tidyCode(groups[index]).replace(/[^0-9A-Z]/g, '');
		let at = index;
		groups[at] = rest.slice(0, GROUP);
		rest = rest.slice(GROUP);
		while (rest && at < GROUPS - 1) {
			groups[++at] = rest.slice(0, GROUP);
			rest = rest.slice(GROUP);
		}
		value = groups.join('');
		if (groups[at].length === GROUP) fields[at + 1]?.focus();
		else if (at !== index) fields[at].focus();
	}

	function goBack(event: KeyboardEvent, index: number) {
		if (event.key !== 'Backspace' || groups[index] || !index) return;
		event.preventDefault();
		fields[index - 1].focus();
	}
</script>

<div class="fields" style:--columns={CARD_COLUMNS}>
	{#each groups, index (index)}
		<input
			type="text"
			autocomplete="off"
			autocapitalize="characters"
			spellcheck="false"
			aria-label={m['key_card.group']({ number: index + 1, count: GROUPS })}
			bind:this={fields[index]}
			bind:value={groups[index]}
			oninput={() => write(index)}
			onkeydown={(event) => goBack(event, index)}
		/>
	{/each}
</div>

<style>
	.fields {
		display: grid;
		grid-template-columns: repeat(var(--columns), minmax(0, 1fr));
		gap: 6px;
	}

	input {
		min-width: 0;
		padding: 7px 2px;
		font-family: ui-monospace, 'Cascadia Code', Consolas, monospace;
		font-size: 1rem;
		text-align: center;
		text-transform: uppercase;
	}
</style>
