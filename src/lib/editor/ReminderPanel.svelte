<script lang="ts">
	import { untrack } from 'svelte';
	import { fromInputValue, suggestedDue, toInputValue } from '../domain/reminder.ts';

	interface Props {
		/** Current due date; the parent recreates the panel for another task. */
		value: string | null;
		onsave: (remindAt: string | null) => void;
	}

	let { value, onsave }: Props = $props();

	let input = $state(untrack(() => toInputValue(value ?? suggestedDue())));
</script>

<div class="reminder-panel" role="group" aria-label="Task due date">
	<label>
		Task due date
		<input type="datetime-local" bind:value={input} />
	</label>
	<button type="button" class="button primary" onclick={() => onsave(fromInputValue(input))}>
		Set
	</button>
	<button type="button" class="button" onclick={() => onsave(null)}>Remove due date</button>
</div>

<style>
	.reminder-panel {
		display: flex;
		flex-wrap: wrap;
		align-items: end;
		gap: 8px;
		padding: 8px 12px;
		border-bottom: 1px solid var(--border);
	}

	label {
		display: grid;
		gap: 4px;
	}
</style>
