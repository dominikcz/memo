<script lang="ts">
	import Plus from '@lucide/svelte/icons/plus';
	import Search from '@lucide/svelte/icons/search';
	import Settings from '@lucide/svelte/icons/settings';
	import Sparkle from '@lucide/svelte/icons/sparkle';
	import { SvelteSet } from 'svelte/reactivity';
	import { browser } from '$app/env';
	import { resolve } from '$app/paths';
	import ImportButton from '#lib/components/ImportButton.svelte';
	import LabelDialog from '#lib/components/LabelDialog.svelte';
	import Logo from '#lib/components/Logo.svelte';
	import NoteList from '#lib/components/NoteList.svelte';
	import type { Selection, SelectionAction } from '#lib/components/selection.ts';
	import SelectionBar from '#lib/components/SelectionBar.svelte';
	import ViewMenu from '#lib/components/ViewMenu.svelte';
	import {
		allLabels,
		filterNotes,
		NO_LABEL,
		NOTE_VIEWS,
		notesHaveBeen,
		notesInView,
		searchNotes,
		sortNotes,
		type NoteView
	} from '#lib/domain/list.ts';
	import type { NoteStatus } from '#lib/domain/note.ts';
	import { platform } from '#lib/platform/registry.ts';
	import { dialogs } from '#lib/state/dialogs.svelte.ts';
	import { listView, selectedLabels } from '#lib/state/list-view.svelte.ts';
	import { enterSelecting, leaveSelecting } from '#lib/state/navigation.ts';
	import { noteList } from '#lib/state/note-list.svelte.ts';
	import { notices } from '#lib/state/notices.svelte.ts';
	import { settings } from '#lib/state/settings.svelte.ts';
	import { copyFormatted, exportToFiles, share } from '#lib/state/transfer.ts';
	import { perform } from '#lib/state/undo.ts';
	import { addLabels, deleteForever, duplicate, setStatus } from '#lib/storage/note-actions.ts';

	if (browser) void noteList.refresh();

	const EMPTY: Record<Exclude<NoteView, 'notes'>, string> = {
		important: 'Nothing important is waiting.',
		reminders: 'No active reminders.',
		archived: 'No archived notes.',
		deleted: 'The trash is empty.'
	};

	const view = $derived(listView.view ?? settings.homeView);
	const inView = $derived(notesInView(noteList.items ?? [], view));
	const labels = $derived(allLabels(inView));
	/** A label that no note has anymore stops filtering; without labels nothing is filtered. */
	const selected = $derived(
		new Set(
			labels.length
				? [...selectedLabels].filter((value) => value === NO_LABEL || labels.includes(value))
				: []
		)
	);
	const visible = $derived(
		sortNotes(filterNotes(searchNotes(inView, listView.search), selected), settings.sort)
	);
	const canCreate = $derived(view !== 'archived' && view !== 'deleted');

	let selecting = $state(false);
	let labelling = $state(false);
	const picked = new SvelteSet<string>();
	/** Only notes on screen take part, so that no action touches something out of sight. */
	const chosen = $derived(visible.filter((note) => picked.has(note.id)));
	const chosenIds = $derived(new Set(chosen.map((note) => note.id)));

	const selection: Selection = {
		get active() {
			return selecting;
		},
		get ids() {
			return chosenIds;
		},
		start(id) {
			selecting = true;
			picked.add(id);
			enterSelecting();
		},
		toggle(id) {
			if (picked.has(id)) picked.delete(id);
			else picked.add(id);
		}
	};

	function clearSelection() {
		selecting = false;
		labelling = false;
		picked.clear();
	}

	function stopSelecting() {
		if (!selecting) return;
		clearSelection();
		leaveSelecting();
	}

	/** “Back” has left the entry of the selection already; it also declines an open question. */
	function onpopstate() {
		if (!selecting) return;
		dialogs.current?.answer(false);
		clearSelection();
	}

	function toggleAll() {
		if (chosen.length === visible.length) picked.clear();
		else visible.forEach((note) => picked.add(note.id));
	}

	/** Changes stored notes, then shows the list as it is now. */
	async function change(failure: string, task: () => Promise<unknown>) {
		stopSelecting();
		try {
			await task();
		} catch (error) {
			notices.error(failure, error);
		}
		await noteList.refresh();
	}

	/** Changes the status of the chosen notes at once, with an offer to undo it. */
	async function move(message: string, failure: string, status: Partial<NoteStatus>) {
		const ids = chosen.map((note) => note.id);
		stopSelecting();
		await perform({
			message,
			failure,
			noteIds: ids,
			preview: () => noteList.preview(ids, (note) => ({ ...note, ...status })),
			run: () => setStatus(platform().notes, ids, status)
		});
	}

	async function onaction(action: SelectionAction) {
		const notes = chosen;
		const ids = notes.map((note) => note.id);
		const counted = `${ids.length} ${ids.length === 1 ? 'note' : 'notes'}`;
		switch (action) {
			case 'label':
				labelling = true;
				break;
			case 'share':
				await share(notes);
				stopSelecting();
				break;
			case 'copy':
				await copyFormatted(notes);
				stopSelecting();
				break;
			case 'export':
				await exportToFiles(notes);
				stopSelecting();
				break;
			case 'archive':
				await move(
					`${notesHaveBeen(ids.length)} moved to the archive`,
					'Failed to archive the notes',
					{ archived: true }
				);
				break;
			case 'unarchive':
				await move(
					`${notesHaveBeen(ids.length)} restored from the archive`,
					'Failed to restore the notes',
					{ archived: false }
				);
				break;
			case 'restore':
				await move(
					`${notesHaveBeen(ids.length)} restored from the trash`,
					'Failed to restore the notes',
					{ deletedAt: null }
				);
				break;
			case 'duplicate':
				await change('Failed to duplicate the notes', () => duplicate(platform().notes, ids));
				break;
			case 'delete':
				if (view !== 'deleted' && settings.useTrash) {
					const agreed = await dialogs.ask({
						title: `Move ${counted} to the trash?`,
						confirm: 'Move to trash',
						danger: true
					});
					if (!agreed) return;
					await move(
						`${notesHaveBeen(ids.length)} moved to the trash`,
						'Failed to delete the notes',
						{
							deletedAt: Date.now()
						}
					);
				} else {
					const agreed = await dialogs.ask({
						title: `Delete ${counted} permanently?`,
						message: 'They will not go to the trash.',
						confirm: 'Delete',
						danger: true
					});
					if (!agreed) return;
					stopSelecting();
					await perform({
						message: `${notesHaveBeen(ids.length)} permanently deleted`,
						failure: 'Failed to delete the notes',
						noteIds: ids,
						preview: () => noteList.preview(ids, () => null),
						run: () =>
							deleteForever(ids, platform().notes, platform().attachments, platform().media)
					});
				}
				break;
		}
	}

	function toggle(value: string) {
		if (selectedLabels.has(value)) selectedLabels.delete(value);
		else selectedLabels.add(value);
	}
</script>

<svelte:head>
	<title>Memo</title>
</svelte:head>

<svelte:window
	{onpopstate}
	onkeydown={(event: KeyboardEvent) => {
		// Escape that closed the menu of the selection bar leaves the selection alone.
		if (
			event.key === 'Escape' &&
			selecting &&
			!labelling &&
			!dialogs.current &&
			!event.defaultPrevented
		) {
			stopSelecting();
		}
	}}
/>

<main class="page">
	<header>
		{#if selecting}
			<SelectionBar
				count={chosen.length}
				allSelected={visible.length > 0 && chosen.length === visible.length}
				view={view === 'archived' || view === 'deleted' ? view : 'active'}
				{onaction}
				ontoggleall={toggleAll}
				onclose={stopSelecting}
			/>
		{:else}
			<Logo />
			<h1>Memo</h1>
			<label class="search">
				<Search size={16} />
				<input
					type="search"
					aria-label="Search notes"
					placeholder="Search"
					bind:value={listView.search}
				/>
			</label>
			<ViewMenu {view} onchange={(next: NoteView) => (listView.view = next)} />
			<a class="icon-button" href={resolve('/settings')} aria-label="Settings" title="Settings">
				<Settings size={20} />
			</a>
		{/if}
	</header>

	{#if view !== 'notes'}
		<h2 class="view-name">{NOTE_VIEWS[view]}</h2>
	{/if}
	{#if view === 'deleted' && inView.length}
		<p class="muted note">
			{settings.useTrash && settings.trashDays !== null
				? `Notes are deleted permanently ${settings.trashDays} days after moving here.`
				: 'Notes stay here until you delete them permanently.'}
		</p>
	{/if}

	{#if labels.length}
		<div class="labels" role="group" aria-label="Label filter">
			<button
				type="button"
				class="chip"
				aria-pressed={selected.size === 0}
				onclick={() => selectedLabels.clear()}
			>
				All
			</button>
			{#each [NO_LABEL, ...labels] as value (value)}
				<button
					type="button"
					class="chip"
					aria-pressed={selected.has(value)}
					onclick={() => toggle(value)}
				>
					{value === NO_LABEL ? 'No label' : value}
				</button>
			{/each}
		</div>
	{/if}

	{#if noteList.items === null}
		<p class="muted">Loading…</p>
	{:else if inView.length === 0 && view === 'notes'}
		<section class="empty">
			<Sparkle size={32} />
			<h2>Start with one thought</h2>
			<p>Write a note, make a list or attach a file. Everything stays on this device.</p>
			<p>Use the + button in the bottom right corner.</p>
			<div>
				<ImportButton buttonClass="link">Or import a backup</ImportButton>
			</div>
		</section>
	{:else if inView.length === 0 && view !== 'notes'}
		<p class="muted">{EMPTY[view]}</p>
	{:else if visible.length === 0}
		<p class="muted">
			{listView.search.trim() ? 'No notes match the search.' : 'No notes for the selected labels.'}
		</p>
	{:else}
		<NoteList notes={visible} label="Notes" focusImportant={view === 'important'} {selection} />
	{/if}
</main>

{#if labelling}
	<LabelDialog
		labels={allLabels(noteList.items ?? [], settings.labels)}
		count={chosen.length}
		onclose={() => (labelling = false)}
		onapply={(added: string[]) => {
			const ids = chosen.map((note) => note.id);
			void change('Failed to add the labels', () => addLabels(platform().notes, ids, added));
		}}
	/>
{/if}

{#if canCreate && !selecting}
	<div class="corner">
		<a class="fab" href={resolve('/note/[[id]]', {})} aria-label="New note" title="New note">
			<Plus size={26} />
		</a>
	</div>
{/if}

<style>
	main {
		/* Room for the two buttons in the corner. */
		padding-bottom: 150px;
	}

	header {
		position: sticky;
		top: 0;
		z-index: 3;
		display: flex;
		align-items: center;
		gap: 8px;
		min-height: 56px;
		padding-block: 10px;
		background: var(--bg);
	}

	h1 {
		margin: 0;
		font-size: 1.25rem;
	}

	.search {
		display: flex;
		flex: 1;
		align-items: center;
		gap: 6px;
		min-width: 0;
		max-width: 36rem;
		height: 36px;
		margin-inline: auto 0;
		padding-inline: 10px;
		border: 1px solid var(--border);
		border-radius: 8px;
		background: var(--surface);
		color: var(--muted);
	}

	.search:focus-within {
		outline: 2px solid var(--accent);
		outline-offset: 1px;
	}

	.search input {
		flex: 1;
		width: 100%;
		min-width: 0;
		border: 0;
		outline: 0;
		background: transparent;
		color: var(--text);
	}

	@media (max-width: 28rem) {
		h1 {
			position: absolute;
			width: 1px;
			height: 1px;
			overflow: hidden;
			clip-path: inset(50%);
		}
	}

	.view-name {
		margin: 0 0 8px;
		font-size: 1.05rem;
	}

	.note {
		margin: 0 0 10px;
		font-size: 0.85rem;
	}

	.empty {
		padding: 42px 24px;
		border: 1px dashed var(--border);
		border-radius: 18px;
		background: var(--surface);
		text-align: center;
	}

	.empty :global(svg) {
		color: var(--accent);
	}

	.empty h2 {
		margin: 12px 0 6px;
		font-size: 1.15rem;
	}

	.empty p {
		margin: 6px 0 0;
		color: var(--muted);
	}

	.labels {
		display: flex;
		flex-wrap: wrap;
		gap: 6px;
		margin-bottom: 14px;
	}

	.labels .chip {
		overflow-wrap: anywhere;
	}

	.corner {
		position: fixed;
		/* The right edge of the content, or of the screen when the content fills it. */
		right: max(
			var(--page-gutter),
			env(safe-area-inset-right),
			(100% - var(--page-width)) / 2 + var(--page-gutter)
		);
		bottom: max(20px, env(safe-area-inset-bottom));
	}

	.empty :global(.link) {
		padding: 0;
		border: 0;
		background: none;
		color: var(--accent);
		text-decoration: underline;
		cursor: pointer;
	}

	.fab {
		display: grid;
		place-items: center;
		width: 56px;
		height: 56px;
		border-radius: 16px;
		background: var(--accent);
		color: var(--accent-text);
		box-shadow: 0 6px 18px rgb(0 0 0 / 0.3);
	}
</style>
