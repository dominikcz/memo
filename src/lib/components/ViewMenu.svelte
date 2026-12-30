<!-- The view switcher of the main screen: a menu, because a `select` cannot show icons. -->
<script lang="ts">
	import ChevronDown from '@lucide/svelte/icons/chevron-down';
	import { NOTE_VIEWS, type NoteView } from '../domain/list.ts';
	import DropdownMenu from './DropdownMenu.svelte';
	import { VIEW_ICONS } from './view-icons.ts';

	let { view, onchange }: { view: NoteView; onchange: (view: NoteView) => void } = $props();

	const Current = $derived(VIEW_ICONS[view]);
	const items = $derived(
		(Object.keys(NOTE_VIEWS) as NoteView[]).map((value) => ({
			value,
			label: NOTE_VIEWS[value],
			icon: VIEW_ICONS[value],
			checked: value === view
		}))
	);
</script>

<div class="view-menu">
	<DropdownMenu
		label="View: {NOTE_VIEWS[view]}"
		menuLabel="View"
		buttonClass="button"
		{items}
		onchoose={onchange}
	>
		<Current size={18} />
		<span class="name">{NOTE_VIEWS[view]}</span>
		<ChevronDown size={14} />
	</DropdownMenu>
</div>

<style>
	.view-menu :global(.button) {
		height: 36px;
		padding-inline: 10px;
	}

	@media (max-width: 40rem) {
		.name {
			display: none;
		}
	}
</style>
