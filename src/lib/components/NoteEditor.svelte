<script lang="ts">
	import Archive from '@lucide/svelte/icons/archive';
	import ArchiveRestore from '@lucide/svelte/icons/archive-restore';
	import ChevronDown from '@lucide/svelte/icons/chevron-down';
	import Copy from '@lucide/svelte/icons/copy';
	import Download from '@lucide/svelte/icons/download';
	import RotateCcw from '@lucide/svelte/icons/rotate-ccw';
	import Share2 from '@lucide/svelte/icons/share-2';
	import Trash2 from '@lucide/svelte/icons/trash-2';
	import { beforeNavigate, goto } from '$app/navigation';
	import type { BeforeNavigate } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { browser } from '$app/env';
	import { onDestroy, untrack } from 'svelte';
	import {
		emptyDraft,
		isBlankDraft,
		normalizeDraft,
		NOTE_COLOR_LABELS,
		NOTE_COLORS,
		NOTE_TYPE_LABELS,
		NOTE_TYPES,
		type Note,
		type NoteDraft,
		type NoteStatus,
		type NoteType
	} from '../domain/note.ts';
	import { fromInputValue, toInputValue } from '../domain/reminder.ts';
	import TodoEditor from '../editor/TodoEditor.svelte';
	import { deferred } from '../editor/deferred.ts';
	import { attachmentRefs, attachmentUrl } from '../markdown/attachments.ts';
	import { docToMarkdown, markdownToDoc } from '../markdown/convert.ts';
	import { toPlainLists, toTaskLists } from '../markdown/lists.ts';
	import { parseTodo, serializeTodo } from '../markdown/todo.ts';
	import { attachmentStore, mediaResolver, noteStore } from '../platform/web.ts';
	import { closeView, replaceAddress } from '../state/navigation.ts';
	import { noteList } from '../state/note-list.svelte.ts';
	import { notices } from '../state/notices.svelte.ts';
	import { settings } from '../state/settings.svelte.ts';
	import { exportToFiles, share } from '../state/transfer.ts';
	import { deleteUnreferenced } from '../storage/cleanup.ts';
	import { duplicate } from '../storage/note-actions.ts';
	import { noteWriter } from '../storage/note-writer.ts';
	import { allLabels } from '../domain/list.ts';
	import MediaItem from './MediaItem.svelte';
	import PageHeader from './PageHeader.svelte';

	/**
	 * The parent recreates the component for every note, so `note` never changes. A new note
	 * calls `onstored` once it gets an id, to let the parent keep this instance.
	 */
	let { note, onstored }: { note: Note | null; onstored: (id: string) => void } = $props();

	const original = untrack(() => note);
	const initial: NoteDraft = original ? { ...original } : emptyDraft();
	/** Content after editor normalization - the reference point for “unsaved changes”. */
	const normalizeBody = ({ type, body }: NoteDraft) =>
		type === 'todo' ? serializeTodo(parseTodo(body)) : docToMarkdown(markdownToDoc(body));
	const baseBody = normalizeBody(initial);
	const baseDraft: NoteDraft = { ...emptyDraft(), ...pickDraft(initial), body: baseBody };

	function pickDraft(source: NoteDraft): NoteDraft {
		const { type, title, body, labels, color, important, remindAt } = source;
		return { type, title, body, labels: [...labels], color, important, remindAt };
	}

	let draft = $state(pickDraft(baseDraft));
	let advanced = $state(
		!!(initial.labels.length || initial.color || initial.important || initial.remindAt)
	);
	let newLabel = $state('');
	let status = $state<'saving' | 'saved' | 'failed' | null>(null);
	let stored = $state(!!original);
	/** Archive and trash state of the stored note. */
	let kept = $state.raw<NoteStatus>({
		archived: original?.archived ?? false,
		deletedAt: original?.deletedAt ?? null
	});
	let editorRef = $state.raw<{ flush: () => void }>();
	let conversion: { before: string; after: string } | null = null;
	const addedAttachments: string[] = [];

	const writer = noteWriter(noteStore, original);
	/** The draft as last written; anything else still has to be saved. */
	let savedSnapshot = JSON.stringify(baseDraft);
	const autosave = deferred(() => void store(), 500);
	/** Set once nothing may be written anymore: the note is deleted or the changes dropped. */
	let done = false;
	let leaving = false;
	let readdressing = false;

	const labelOptions = $derived(
		[...new Set([...allLabels(noteList.items ?? []), ...draft.labels])].sort((a, b) =>
			a.localeCompare(b, 'en')
		)
	);
	const media = $derived(
		draft.type === 'note' ? attachmentRefs(draft.body).filter((ref) => !ref.image) : []
	);

	if (browser) void noteList.refresh();

	const loadEditor = () => import('../editor/MarkdownEditor.svelte');

	function changeType(type: NoteType) {
		if (type === draft.type) return;
		editorRef?.flush();
		const before = draft.body;
		// Switching back without content changes restores the original, formatting included.
		const after =
			conversion?.after === before
				? conversion.before
				: type === 'todo'
					? toTaskLists(before)
					: toPlainLists(before);
		conversion = { before, after };
		draft.body = after;
		draft.type = type;
	}

	function addLabel() {
		const label = newLabel.trim();
		if (label && !draft.labels.includes(label)) draft.labels.push(label);
		newLabel = '';
	}

	function toggleLabel(label: string) {
		draft.labels = draft.labels.includes(label)
			? draft.labels.filter((l) => l !== label)
			: [...draft.labels, label];
	}

	const changed = () => {
		editorRef?.flush();
		return JSON.stringify(draft) !== savedSnapshot;
	};

	/** A new note that was emptied again should not stay behind. */
	const abandoned = () => !original && isBlankDraft(draft);

	/** Writes the current draft; `false` when storing failed, which has been reported. */
	async function store(): Promise<boolean> {
		editorRef?.flush();
		autosave.cancel();
		const snapshot = JSON.stringify(draft);
		if (done || snapshot === savedSnapshot) return true;
		const data = normalizeDraft(pickDraft(draft));
		if (data.body === baseBody) data.body = initial.body;
		// A new note is not worth keeping until something is written in it.
		if (!writer.note && isBlankDraft(data)) return true;

		status = 'saving';
		let record: Note;
		try {
			record = await writer.save(data);
		} catch (error) {
			status = 'failed';
			notices.error('Failed to save the note', error);
			return false;
		}
		savedSnapshot = snapshot;
		status = 'saved';
		if (!original && !stored && !leaving && !done) await showAddress(record.id);
		return true;
	}

	/** A new note gets its own address, so that reloading keeps editing it. */
	async function showAddress(id: string) {
		stored = true;
		onstored(id);
		readdressing = true;
		await replaceAddress(resolve('/note/[[id]]', { id }));
		readdressing = false;
	}

	/** Saves and then repeats the navigation that was cancelled to make time for it. */
	async function saveAndLeave(navigation: BeforeNavigate) {
		const delta = navigation.type === 'popstate' ? navigation.delta : undefined;
		const to = navigation.to?.url;
		// Cancelling Back makes the router step forward again; replay only after that finished.
		const restored = delta
			? new Promise((resolved) => addEventListener('popstate', resolved, { once: true }))
			: null;

		addLabel();
		let saved: boolean;
		if (abandoned()) {
			autosave.cancel();
			saved = await writer.delete().then(
				() => true,
				(error: unknown) => {
					notices.error('Failed to delete the empty note', error);
					return false;
				}
			);
		} else {
			saved = await store();
		}
		if (!saved && !confirm('Saving failed. Leave and discard your changes?')) {
			leaving = false;
			return;
		}
		await restored;

		// “Forward” should lead to the saved note, not to an empty form.
		if (delta && writer.note && !stored) await showAddress(writer.note.id);
		done = true;
		if (delta) {
			history.go(delta);
		} else if (to) {
			// The target comes from the cancelled navigation, so it is already resolved.
			// eslint-disable-next-line svelte/no-navigation-without-resolve
			await goto(to, { replace: true });
		}
	}

	/** Writes the open draft, for an action on the whole note; `null` when there is nothing. */
	async function written(): Promise<Note | null> {
		addLabel();
		return (await store()) ? writer.note : null;
	}

	async function shareNote() {
		const current = await written();
		if (current) await share([current]);
	}

	async function exportNote() {
		const current = await written();
		if (current) await exportToFiles([current]);
	}

	/** Opens the copy in place of the original. */
	async function duplicateNote() {
		const current = await written();
		if (!current) return;
		try {
			const [copy] = await duplicate(noteStore, [current.id]);
			await replaceAddress(resolve('/note/[[id]]', { id: copy.id }));
			notices.info('Duplicated - you are now editing the copy');
		} catch (error) {
			notices.error('Failed to duplicate the note', error);
		}
	}

	async function setStatus(change: Partial<NoteStatus>, failure: string): Promise<boolean> {
		if (!(await written())) return false;
		try {
			await writer.setStatus(change);
		} catch (error) {
			notices.error(failure, error);
			return false;
		}
		kept = { ...kept, ...change };
		return true;
	}

	/** An archived note leaves the list it was opened from. */
	async function toggleArchived() {
		const archived = !kept.archived;
		const done = await setStatus({ archived }, 'Failed to archive the note');
		if (done && archived) await closeView();
	}

	const restore = () => setStatus({ deletedAt: null }, 'Failed to restore the note');

	async function remove() {
		if (settings.useTrash && kept.deletedAt === null) {
			if (!confirm('Move this note to the trash?')) return;
			if (await setStatus({ deletedAt: Date.now() }, 'Failed to delete the note')) {
				await closeView();
			}
			return;
		}
		if (!confirm('Delete this note permanently? This cannot be undone.')) return;
		autosave.cancel();
		done = true;
		try {
			await writer.delete();
		} catch (error) {
			done = false;
			notices.error('Failed to delete the note', error);
			return;
		}
		await closeView();
	}

	beforeNavigate((navigation) => {
		// Receiving an address is not leaving; a “Back” pressed meanwhile still is.
		if (done || (readdressing && navigation.type === 'goto')) return;
		if (leaving) return navigation.cancel();
		const unsaved =
			changed() || !!newLabel.trim() || writer.busy || (abandoned() && writer.note !== null);
		if (!unsaved) return;
		if (navigation.type === 'leave') {
			// Closing the tab cannot wait; the browser asks, which gives the write time to finish.
			addLabel();
			void store();
			return navigation.cancel();
		}
		navigation.cancel();
		leaving = true;
		void saveAndLeave(navigation);
	});

	// Every change to the draft is saved after a short pause.
	$effect(() => {
		const snapshot = JSON.stringify(draft);
		untrack(() => {
			if (snapshot !== savedSnapshot) autosave.schedule();
		});
	});

	onDestroy(() => {
		autosave.cancel();
		// Attachments are kept while editing, because undo may bring them back.
		const candidates = [...addedAttachments, ...attachmentRefs(initial.body).map((r) => r.id)];
		void deleteUnreferenced(candidates, noteStore, attachmentStore, mediaResolver).catch(
			(error: unknown) => notices.error('Failed to delete unused attachments', error)
		);
	});

	function onkeydown(event: KeyboardEvent) {
		if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 's') {
			event.preventDefault();
			void store();
		}
	}
</script>

<svelte:window {onkeydown} />
<svelte:document onvisibilitychange={() => document.visibilityState === 'hidden' && void store()} />

<main class="page">
	<PageHeader title={stored ? 'Edit note' : 'New note'} onback={closeView}>
		{#snippet actions()}
			<span class="save-status muted" role="status">
				{#if status === 'saving'}Saving…{:else if status === 'saved'}Saved{:else if status}Not saved{/if}
			</span>
		{/snippet}
	</PageHeader>

	<div class="form">
		{#if kept.deletedAt !== null}
			<div class="banner">
				<span>This note is in the trash.</span>
				<button type="button" class="button" onclick={restore}>Restore</button>
			</div>
		{:else if kept.archived}
			<div class="banner">
				<span>This note is archived.</span>
				<button type="button" class="button" onclick={toggleArchived}>Unarchive</button>
			</div>
		{/if}

		<fieldset class="types">
			<legend class="visually-hidden">Note type</legend>
			{#each NOTE_TYPES as type (type)}
				<label class="chip">
					<input
						type="radio"
						name="type"
						class="visually-hidden"
						value={type}
						checked={draft.type === type}
						onchange={() => changeType(type)}
					/>
					{NOTE_TYPE_LABELS[type]}
				</label>
			{/each}
		</fieldset>

		<input
			class="title"
			type="text"
			placeholder="Title"
			aria-label="Title"
			bind:value={draft.title}
		/>

		{#if draft.type === 'todo'}
			<TodoEditor
				bind:this={editorRef}
				value={untrack(() => draft.body)}
				startWithItem={original?.type !== 'todo'}
				onchange={(markdown: string) => (draft.body = markdown)}
				onattach={(id: string) => addedAttachments.push(id)}
			/>
		{:else}
			{#await loadEditor()}
				<p class="muted">Loading editor…</p>
			{:then { default: MarkdownEditor }}
				<MarkdownEditor
					bind:this={editorRef}
					value={untrack(() => draft.body)}
					onchange={(markdown: string) => (draft.body = markdown)}
					onattach={(id: string) => addedAttachments.push(id)}
				/>
			{:catch error}
				<p role="alert">Failed to load the editor: {String(error)}</p>
			{/await}
		{/if}

		{#if media.length}
			<ul class="media" aria-label="Attached recordings">
				{#each media as ref (ref.id)}
					<MediaItem url={attachmentUrl(ref.id)} name={ref.name} />
				{/each}
			</ul>
		{/if}

		<button
			type="button"
			class="button toggle"
			aria-expanded={advanced}
			aria-controls="advanced"
			onclick={() => (advanced = !advanced)}
		>
			<ChevronDown size={18} class={advanced ? 'open' : ''} /> Advanced
		</button>

		{#if advanced}
			<div id="advanced" class="advanced">
				<fieldset>
					<legend>Labels</legend>
					<div class="row">
						{#each labelOptions as label (label)}
							<button
								type="button"
								class="chip"
								aria-pressed={draft.labels.includes(label)}
								onclick={() => toggleLabel(label)}
							>
								{label}
							</button>
						{/each}
					</div>
					<div class="row">
						<input
							type="text"
							placeholder="New label"
							aria-label="New label"
							maxlength="40"
							bind:value={newLabel}
							onkeydown={(event) => {
								if (event.key === 'Enter') {
									event.preventDefault();
									addLabel();
								}
							}}
						/>
						<button type="button" class="button" onclick={addLabel}>Add</button>
					</div>
				</fieldset>

				<fieldset>
					<legend>Color</legend>
					<div class="row">
						<label class="chip">
							<input type="radio" name="color" value={null} bind:group={draft.color} />
							none
						</label>
						{#each NOTE_COLORS as color (color)}
							<label class="swatch" title={NOTE_COLOR_LABELS[color]}>
								<input
									type="radio"
									name="color"
									class="visually-hidden"
									value={color}
									aria-label={NOTE_COLOR_LABELS[color]}
									bind:group={draft.color}
								/>
								<span style:background="var(--note-{color})"></span>
							</label>
						{/each}
					</div>
				</fieldset>

				<label class="check">
					<input type="checkbox" bind:checked={draft.important} />
					Important note
				</label>

				<label class="field">
					Reminder
					<input
						type="datetime-local"
						bind:value={
							() => toInputValue(draft.remindAt),
							(value) => (draft.remindAt = fromInputValue(value))
						}
					/>
				</label>

				<fieldset>
					<legend>Actions</legend>
					<div class="row">
						<button type="button" class="button" disabled={!stored} onclick={shareNote}>
							<Share2 size={16} /> Share
						</button>
						<button type="button" class="button" disabled={!stored} onclick={exportNote}>
							<Download size={16} /> Export
						</button>
						<button type="button" class="button" disabled={!stored} onclick={duplicateNote}>
							<Copy size={16} /> Duplicate
						</button>
						{#if kept.deletedAt !== null}
							<button type="button" class="button" onclick={restore}>
								<RotateCcw size={16} /> Restore from trash
							</button>
						{:else}
							<button type="button" class="button" disabled={!stored} onclick={toggleArchived}>
								{#if kept.archived}
									<ArchiveRestore size={16} /> Remove from archive
								{:else}
									<Archive size={16} /> Archive
								{/if}
							</button>
						{/if}
						<button type="button" class="button danger" disabled={!stored} onclick={remove}>
							<Trash2 size={16} />
							{kept.deletedAt === null ? 'Delete' : 'Delete permanently'}
						</button>
					</div>
				</fieldset>
			</div>
		{/if}
	</div>
</main>

<style>
	.form {
		display: grid;
		gap: 14px;
		padding-bottom: 48px;
	}

	.save-status {
		font-size: 0.8rem;
	}

	fieldset {
		margin: 0;
		padding: 0;
		border: 0;
		min-width: 0;
	}

	legend {
		margin-bottom: 6px;
		padding: 0;
		font-weight: 600;
		font-size: 0.85rem;
	}

	.types,
	.row {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 6px;
	}

	.title {
		width: 100%;
		font-size: calc(1.2 * var(--note-font-size));
		font-weight: 600;
	}

	.media {
		display: grid;
		gap: 12px;
		margin: 0;
		padding: 0;
		list-style: none;
		font-size: var(--note-font-size);
	}

	.toggle {
		justify-self: start;
	}

	.toggle :global(svg) {
		transition: rotate 0.15s;
	}

	.toggle :global(svg.open) {
		rotate: 180deg;
	}

	.advanced {
		display: grid;
		gap: 16px;
		padding: 16px;
		border: 1px solid var(--border);
		border-radius: var(--radius);
	}

	.advanced .row + .row {
		margin-top: 8px;
	}

	.check {
		display: flex;
		align-items: center;
		gap: 8px;
	}

	.field {
		display: grid;
		gap: 4px;
		justify-self: start;
	}

	.banner {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: 8px;
		padding: 10px 14px;
		border: 1px solid var(--accent);
		border-radius: var(--radius);
		background: var(--accent-soft);
	}

	.danger {
		color: var(--danger);
	}
</style>
