<!-- Adds a label, wherever labels are chosen or managed. -->
<script lang="ts">
	import Plus from '@lucide/svelte/icons/plus';
	import { m } from '../paraglide/messages.js';

	interface Props {
		/** The text typed so far, for a parent that keeps it when the form is left. */
		value?: string;
		/** Returns why the label cannot be added, or nothing. */
		onadd: (label: string) => string | void;
	}

	let { value = $bindable(''), onadd }: Props = $props();

	let problem = $state('');

	function add(event: SubmitEvent) {
		event.preventDefault();
		const label = value.trim();
		if (!label) return;
		problem = onadd(label) || '';
		if (!problem) value = '';
	}
</script>

<form class="add-form" onsubmit={add}>
	<input
		type="text"
		aria-label={m['common.new_label']()}
		placeholder={m['common.new_label']()}
		maxlength="40"
		bind:value
		oninput={() => (problem = '')}
	/>
	<button type="submit" class="button" disabled={!value.trim()}>
		<Plus size={16} />
		{m['common.add_label']()}
	</button>
</form>
{#if problem}
	<p class="add-problem" role="alert">{problem}</p>
{/if}
