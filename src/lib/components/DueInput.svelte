<script lang="ts">
	import type { HTMLInputAttributes } from 'svelte/elements';
	import { fromInputValue, toInputValue } from '../domain/reminder.ts';

	interface Props extends Omit<HTMLInputAttributes, 'type' | 'value' | 'onchange'> {
		/** `YYYY-MM-DD HH:mm`, or nothing when there is no date. */
		value: string | null;
		onchange: (remindAt: string | null) => void;
	}

	let { value, onchange, ...rest }: Props = $props();

	let typed = $state('');
	// What is not a date yet, such as a year of one digit, has to stay in the field to be finished.
	const shown = $derived(fromInputValue(typed) === value ? typed : toInputValue(value));
</script>

<input
	{...rest}
	type="datetime-local"
	bind:value={
		() => shown,
		(input) => {
			typed = input;
			onchange(fromInputValue(input));
		}
	}
/>
