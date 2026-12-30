<script lang="ts">
	import type { Note } from '../domain/note.ts';
	import { settings } from '../state/settings.svelte.ts';
	import { masonryItem } from './masonry.ts';
	import NoteCard from './NoteCard.svelte';
	import type { Selection } from './selection.ts';

	interface Props {
		notes: Note[];
		label?: string;
		focusImportant?: boolean;
		selection?: Selection;
	}

	let { notes, label, focusImportant, selection }: Props = $props();
</script>

<ul class={['cards', settings.view]} aria-label={label}>
	{#each notes as note (note.id)}
		<li {@attach settings.view === 'grid' && masonryItem}>
			<NoteCard
				{note}
				{focusImportant}
				selecting={selection?.active}
				selected={selection?.ids.has(note.id)}
				onselect={selection &&
					(() => (selection.active ? selection.toggle(note.id) : selection.start(note.id)))}
			/>
		</li>
	{/each}
</ul>
