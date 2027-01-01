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
		notesInView,
		searchNotes,
		sortNotes,
		type NoteView
	} from '#lib/domain/list.ts';
	import type { NoteStatus } from '#lib/domain/note.ts';
	import { formatLocale } from '#lib/i18n.ts';
	import { m } from '#lib/paraglide/messages.js';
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

	const view = $derived(listView.view ?? settings.homeView);
	const inView = $derived(notesInView(noteList.items ?? [], view));
	const labels = $derived(allLabels(inView, formatLocale()));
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
	let labeling = $state(false);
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
		labeling = false;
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
		const count = ids.length;
		switch (action) {
			case 'label':
				labeling = true;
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
				await move(m['selection.archived']({ count }), m['errors.archive_notes'](), {
					archived: true
				});
				break;
			case 'unarchive':
				await move(m['selection.unarchived']({ count }), m['errors.restore_notes'](), {
					archived: false
				});
				break;
			case 'restore':
				await move(m['selection.restored']({ count }), m['errors.restore_notes'](), {
					deletedAt: null
				});
				break;
			case 'duplicate':
				await change(m['errors.duplicate_notes'](), () => duplicate(platform().notes, ids));
				break;
			case 'delete':
				if (view !== 'deleted' && settings.useTrash) {
					const agreed = await dialogs.ask({
						title: m['selection.ask_trash']({ count }),
						confirm: m['actions.move_to_trash'](),
						danger: true
					});
					if (!agreed) return;
					await move(m['selection.trashed']({ count }), m['errors.delete_notes'](), {
						deletedAt: Date.now()
					});
				} else {
					const agreed = await dialogs.ask({
						title: m['selection.ask_delete']({ count }),
						message: m['selection.ask_delete_hint']({ count }),
						confirm: m['common.delete'](),
						danger: true
					});
					if (!agreed) return;
					stopSelecting();
					await perform({
						message: m['selection.deleted']({ count }),
						failure: m['errors.delete_notes'](),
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
			!labeling &&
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
					aria-label={m['home.search_notes']()}
					placeholder={m['home.search']()}
					bind:value={listView.search}
				/>
			</label>
			<ViewMenu {view} onchange={(next: NoteView) => (listView.view = next)} />
			<a
				class="icon-button"
				href={resolve('/settings')}
				aria-label={m['common.settings']()}
				title={m['common.settings']()}
			>
				<Settings size={20} />
			</a>
		{/if}
	</header>

	{#if view !== 'notes'}
		<h2 class="view-name">{m[`views.${view}`]()}</h2>
	{/if}
	{#if view === 'deleted' && inView.length}
		<p class="muted note">
			{settings.useTrash && settings.trashDays !== null
				? m['home.trash_days']({ count: settings.trashDays })
				: m['home.trash_kept']()}
		</p>
	{/if}

	{#if labels.length}
		<div class="labels" role="group" aria-label={m['home.label_filter']()}>
			<button
				type="button"
				class="chip"
				aria-pressed={selected.size === 0}
				onclick={() => selectedLabels.clear()}
			>
				{m['home.all_labels']()}
			</button>
			{#each [NO_LABEL, ...labels] as value (value)}
				<button
					type="button"
					class="chip"
					aria-pressed={selected.has(value)}
					onclick={() => toggle(value)}
				>
					{value === NO_LABEL ? m['home.no_label']() : value}
				</button>
			{/each}
		</div>
	{/if}

	{#if noteList.items === null}
		<p class="muted">{m['common.loading']()}</p>
	{:else if inView.length === 0 && view === 'notes'}
		<section class="empty">
			<Sparkle size={32} />
			<h2>{m['home.start_title']()}</h2>
			<p>{m['home.start_text']()}</p>
			<p>{m['home.start_hint']()}</p>
			<div>
				<ImportButton buttonClass="link">{m['home.import_backup']()}</ImportButton>
			</div>
		</section>
	{:else if inView.length === 0 && view !== 'notes'}
		<p class="muted">{m[`home.empty_${view}`]()}</p>
	{:else if visible.length === 0}
		<p class="muted">
			{listView.search.trim() ? m['home.nothing_found']() : m['home.nothing_labeled']()}
		</p>
	{:else}
		<NoteList
			notes={visible}
			label={m['views.notes']()}
			focusImportant={view === 'important'}
			{selection}
		/>
	{/if}
</main>

{#if labeling}
	<LabelDialog
		labels={allLabels(noteList.items ?? [], formatLocale(), settings.labels)}
		count={chosen.length}
		onclose={() => (labeling = false)}
		onapply={(added: string[]) => {
			const ids = chosen.map((note) => note.id);
			void change(m['errors.add_labels'](), () => addLabels(platform().notes, ids, added));
		}}
	/>
{/if}

{#if canCreate && !selecting}
	<div class="corner">
		<a
			class="fab"
			href={resolve('/note/[[id]]', {})}
			aria-label={m['home.new_note']()}
			title={m['home.new_note']()}
		>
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
		min-height: calc(56px + var(--safe-top));
		padding-block: calc(10px + var(--safe-top)) 10px;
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
