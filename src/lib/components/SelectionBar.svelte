<!-- Replaces the header while notes are being selected. -->
<script lang="ts">
	import Archive from '@lucide/svelte/icons/archive';
	import ArchiveRestore from '@lucide/svelte/icons/archive-restore';
	import ClipboardType from '@lucide/svelte/icons/clipboard-type';
	import Copy from '@lucide/svelte/icons/copy';
	import Download from '@lucide/svelte/icons/download';
	import EllipsisVertical from '@lucide/svelte/icons/ellipsis-vertical';
	import ListChecks from '@lucide/svelte/icons/list-checks';
	import ListX from '@lucide/svelte/icons/list-x';
	import RotateCcw from '@lucide/svelte/icons/rotate-ccw';
	import Share2 from '@lucide/svelte/icons/share-2';
	import Tag from '@lucide/svelte/icons/tag';
	import Trash2 from '@lucide/svelte/icons/trash-2';
	import X from '@lucide/svelte/icons/x';
	import { m } from '../paraglide/messages.js';
	import DropdownMenu from './DropdownMenu.svelte';
	import type { MenuItem } from './menu.ts';
	import type { SelectionAction } from './selection.ts';

	interface Props {
		count: number;
		allSelected: boolean;
		/** Which actions make sense depends on where the notes are. */
		view: 'active' | 'archived' | 'deleted';
		onaction: (action: SelectionAction) => void;
		ontoggleall: () => void;
		onclose: () => void;
	}

	let { count, allSelected, view, onaction, ontoggleall, onclose }: Props = $props();

	/** Always at hand; the rest is in a menu that names them. */
	const actions = $derived(
		view === 'deleted'
			? ([
					['restore', m['actions.restore'](), RotateCcw],
					['delete', m['actions.delete_permanently'](), Trash2]
				] as const)
			: ([
					view === 'archived'
						? (['unarchive', m['actions.unarchive'](), ArchiveRestore] as const)
						: (['archive', m['actions.archive'](), Archive] as const),
					['delete', m['actions.delete'](), Trash2]
				] as const)
	);
	const more = $derived<MenuItem<SelectionAction>[]>([
		{ value: 'label', label: m['actions.add_labels'](), icon: Tag },
		{ value: 'share', label: m['actions.share'](), icon: Share2 },
		{ value: 'copy', label: m['actions.copy_formatted'](), icon: ClipboardType },
		{ value: 'export', label: m['actions.export'](), icon: Download },
		{ value: 'duplicate', label: m['actions.duplicate'](), icon: Copy }
	]);
</script>

<div class="bar" role="toolbar" aria-label={m['selection.toolbar']()}>
	<button type="button" class="icon-button" aria-label={m['selection.cancel']()} onclick={onclose}>
		<X size={22} />
	</button>
	<span class="count" aria-live="polite">
		{count} <span class="word">{m['selection.selected']({ count })}</span>
	</span>
	<button
		type="button"
		class="icon-button"
		aria-label={allSelected ? m['selection.deselect_all']() : m['selection.select_all']()}
		title={allSelected ? m['selection.deselect_all']() : m['selection.select_all']()}
		onclick={ontoggleall}
	>
		{#if allSelected}<ListX size={22} />{:else}<ListChecks size={22} />{/if}
	</button>
	<div class="actions">
		{#each actions as [action, label, Icon] (action)}
			<button
				type="button"
				class={['icon-button', { danger: action === 'delete' }]}
				aria-label={label}
				title={label}
				disabled={!count}
				onclick={() => onaction(action)}
			>
				<Icon size={22} />
			</button>
		{/each}
		{#if view !== 'deleted'}
			<DropdownMenu
				label={m['actions.more']()}
				menuLabel={m['actions.more']()}
				buttonClass="icon-button"
				items={more}
				disabled={!count}
				onchoose={onaction}
			>
				<EllipsisVertical size={22} />
			</DropdownMenu>
		{/if}
	</div>
</div>

<style>
	.bar {
		display: flex;
		flex: 1;
		align-items: center;
		gap: 4px;
		min-width: 0;
		/* Buttons big enough for a finger, without making the header taller than usual. */
		margin-block: -4px;
	}

	.bar :global(.icon-button) {
		width: 44px;
		height: 44px;
	}

	.count {
		font-weight: 600;
		white-space: nowrap;
	}

	.actions {
		display: flex;
		margin-left: auto;
	}

	/* A second row would push the cards from under the finger that started the selection. */
	@media (max-width: 30rem) {
		.word {
			position: absolute;
			width: 1px;
			height: 1px;
			overflow: hidden;
			clip-path: inset(50%);
		}
	}
</style>
