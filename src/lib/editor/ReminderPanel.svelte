<script lang="ts">
	import { untrack } from 'svelte';
	import DueInput from '../components/DueInput.svelte';
	import { suggestedDue } from '../domain/reminder.ts';
	import { m } from '../paraglide/messages.js';
	import { notificationOffer } from '../state/reminders.ts';

	interface Props {
		/** Current due date; the parent recreates the panel for another task. */
		value: string | null;
		onchange: (remindAt: string | null) => void;
		/** The parent also closes the panel when its text gets the focus back. */
		onclose: () => void;
	}

	let { value, onchange, onclose }: Props = $props();

	const offerNotifications = notificationOffer();

	function save(remindAt: string | null) {
		onchange(remindAt);
		offerNotifications(remindAt);
	}

	const open = (input: HTMLInputElement) =>
		untrack(() => {
			if (!value) save(suggestedDue());
			input.focus();
		});
</script>

<div class="reminder-panel" role="group" aria-label={m['toolbar.task_due_date']()}>
	<label>
		{m['toolbar.task_due_date']()}
		<DueInput
			{value}
			onchange={save}
			onkeydown={(event: KeyboardEvent) => {
				if (event.key !== 'Enter' && event.key !== 'Escape') return;
				event.preventDefault();
				onclose();
			}}
			{@attach open}
		/>
	</label>
	<button
		type="button"
		class="button"
		onclick={() => {
			onchange(null);
			onclose();
		}}
	>
		{m['toolbar.remove_due_date']()}
	</button>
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
