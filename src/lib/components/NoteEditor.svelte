<script lang="ts">
	import Archive from '@lucide/svelte/icons/archive';
	import ArchiveRestore from '@lucide/svelte/icons/archive-restore';
	import Bell from '@lucide/svelte/icons/bell';
	import ChevronDown from '@lucide/svelte/icons/chevron-down';
	import ClipboardType from '@lucide/svelte/icons/clipboard-type';
	import Copy from '@lucide/svelte/icons/copy';
	import Download from '@lucide/svelte/icons/download';
	import EllipsisVertical from '@lucide/svelte/icons/ellipsis-vertical';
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
		NOTE_TYPE_LABELS,
		NOTE_TYPES,
		type Note,
		type NoteDraft,
		type NoteStatus,
		type NoteType
	} from '../domain/note.ts';
	import { fromInputValue, suggestedDue, toInputValue } from '../domain/reminder.ts';
	import { colorName, type PaletteColor } from '../domain/palette.ts';
	import TodoEditor from '../editor/TodoEditor.svelte';
	import { deferred } from '../editor/deferred.ts';
	import { attachmentRefs } from '../markdown/attachments.ts';
	import { docToMarkdown, markdownToDoc } from '../markdown/convert.ts';
	import { toPlainLists, toTaskLists } from '../markdown/lists.ts';
	import { parseTodo, serializeTodo } from '../markdown/todo.ts';
	import { platform } from '../platform/registry.ts';
	import { closeView, replaceAddress } from '../state/navigation.ts';
	import { dialogs } from '../state/dialogs.svelte.ts';
	import { noteList } from '../state/note-list.svelte.ts';
	import { notices } from '../state/notices.svelte.ts';
	import { offerNotifications } from '../state/reminders.ts';
	import { settings } from '../state/settings.svelte.ts';
	import { copyFormatted, exportToFiles, share } from '../state/transfer.ts';
	import { offerUndo } from '../state/undo.ts';
	import { deleteUnreferenced } from '../storage/cleanup.ts';
	import { deleteForever, duplicate, setStatus as setNoteStatus } from '../storage/note-actions.ts';
	import { noteWriter } from '../storage/note-writer.ts';
	import { allLabels } from '../domain/list.ts';
	import AddColor from './AddColor.svelte';
	import AddLabel from './AddLabel.svelte';
	import DropdownMenu from './DropdownMenu.svelte';
	import type { MenuItem } from './menu.ts';
	import PageHeader from './PageHeader.svelte';

	/**
	 * The parent recreates the component for every note, so `note` never changes. A new note
	 * calls `onstored` once it gets an id, to let the parent keep this instance.
	 */
	let { note, onstored }: { note: Note | null; onstored: (id: string) => void } = $props();
	const uid = $props.id();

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
	// Stays while the field is being edited, when its value is incomplete for a moment.
	let reminderShown = $state(!!initial.remindAt);

	/** With a date filled in already, the picker of the system opens with it selected. */
	function addReminder() {
		draft.remindAt = suggestedDue();
		reminderShown = true;
		offerNotifications(draft.remindAt);
	}

	function removeReminder() {
		draft.remindAt = null;
		reminderShown = false;
	}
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

	const writer = noteWriter(platform().notes, original);
	/** The draft as last written; anything else still has to be saved. */
	let savedSnapshot = JSON.stringify(baseDraft);
	const autosave = deferred(() => void store(), 500);
	/** Set once nothing may be written anymore: the note is deleted or the changes dropped. */
	let done = false;
	let leaving = false;
	let readdressing = false;

	const labelOptions = $derived(
		allLabels(noteList.items ?? [], [...settings.labels, ...draft.labels])
	);

	if (browser) void noteList.refresh();
	// Undoing an earlier change now would be overwritten by the next save.
	if (original) notices.forget(original.id);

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
		if (
			!saved &&
			!(await dialogs.ask({
				title: 'Saving failed',
				message: 'Leave and discard your changes?',
				confirm: 'Discard changes',
				cancel: 'Stay',
				danger: true
			}))
		) {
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

	async function copyNote() {
		const current = await written();
		if (current) await copyFormatted([current]);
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
			const [copy] = await duplicate(platform().notes, [current.id]);
			await replaceAddress(resolve('/note/[[id]]', { id: copy.id }));
			notices.info('The note has been duplicated. You are now editing the copy');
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

	/** An archived note leaves the list it was opened from, so it can be taken back from there. */
	async function toggleArchived() {
		const archived = !kept.archived;
		if (!(await setStatus({ archived }, 'Failed to archive the note'))) return;
		// Here the button that takes it back stays at hand.
		if (!archived) return void notices.info('The note has been restored from the archive');
		const id = writer.note!.id;
		noteList.preview([id], (note) => ({ ...note, archived }));
		await closeView();
		offerUndo(
			'The note has been moved to the archive',
			() => setNoteStatus(platform().notes, [id], { archived: false }),
			[id]
		);
	}

	async function restore() {
		if (await setStatus({ deletedAt: null }, 'Failed to restore the note')) {
			notices.info('The note has been restored from the trash');
		}
	}

	async function remove() {
		if (settings.useTrash && kept.deletedAt === null) {
			const agreed = await dialogs.ask({
				title: 'Move this note to the trash?',
				confirm: 'Move to trash',
				danger: true
			});
			if (!agreed) return;
			if (await setStatus({ deletedAt: Date.now() }, 'Failed to delete the note')) {
				const id = writer.note!.id;
				noteList.preview([id], () => null);
				await closeView();
				offerUndo(
					'The note has been moved to the trash',
					() => setNoteStatus(platform().notes, [id], { deletedAt: null }),
					[id]
				);
			}
			return;
		}
		const agreed = await dialogs.ask({
			title: 'Delete this note permanently?',
			message: 'It will not go to the trash.',
			confirm: 'Delete',
			danger: true
		});
		if (!agreed) return;
		// What “undo” brings back is the stored version, so store the latest one first.
		await store();
		const id = writer.note?.id;
		if (!id) return;
		done = true;
		let undo;
		try {
			undo = await deleteForever([id], platform().notes, platform().attachments, platform().media);
		} catch (error) {
			done = false;
			notices.error('Failed to delete the note', error);
			return;
		}
		noteList.preview([id], () => null);
		await closeView();
		offerUndo('The note has been permanently deleted', undo, [id]);
	}

	type Action = 'share' | 'copy' | 'export' | 'duplicate' | 'restore' | 'archive' | 'delete';

	/** The menu of the header; what can be done depends on where the note is. */
	const noteActions = $derived<MenuItem<Action>[]>([
		{ value: 'share', label: 'Share', icon: Share2 },
		{ value: 'copy', label: 'Copy formatted', icon: ClipboardType },
		{ value: 'export', label: 'Export', icon: Download },
		{ value: 'duplicate', label: 'Duplicate', icon: Copy },
		kept.deletedAt !== null
			? { value: 'restore', label: 'Restore from trash', icon: RotateCcw }
			: kept.archived
				? { value: 'archive', label: 'Restore from archive', icon: ArchiveRestore }
				: { value: 'archive', label: 'Archive', icon: Archive },
		{
			value: 'delete',
			label: kept.deletedAt === null ? 'Delete' : 'Delete permanently',
			icon: Trash2,
			danger: true
		}
	]);

	const handlers: Record<Action, () => Promise<void>> = {
		share: shareNote,
		copy: copyNote,
		export: exportNote,
		duplicate: duplicateNote,
		restore,
		archive: toggleArchived,
		delete: remove
	};

	const onaction = (action: Action) => void handlers[action]();

	beforeNavigate((navigation) => {
		// Receiving an address is not leaving; a “Back” pressed meanwhile still is.
		if (done || (readdressing && navigation.type === 'goto')) return;
		if (platform().capture.isRecording()) {
			notices.info('Stop or discard the recording first');
			return navigation.cancel();
		}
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
		void deleteUnreferenced(
			candidates,
			platform().notes,
			platform().attachments,
			platform().media
		).catch((error: unknown) => notices.error('Failed to delete unused attachments', error));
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
			<DropdownMenu
				label="More actions"
				menuLabel="More actions"
				buttonClass="icon-button"
				items={noteActions}
				disabled={!stored}
				onchoose={onaction}
			>
				<EllipsisVertical size={22} />
			</DropdownMenu>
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
				<button type="button" class="button" onclick={toggleArchived}>Restore from archive</button>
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
					<div class="adding">
						<AddLabel bind:value={newLabel} onadd={addLabel} />
					</div>
				</fieldset>

				<fieldset>
					<legend>Color</legend>
					<div class="row">
						<label class="chip">
							<input type="radio" name="color" value={null} bind:group={draft.color} />
							none
						</label>
						{#each settings.colors as color (color.id)}
							<label class="swatch" title={colorName(color.value)}>
								<input
									type="radio"
									name="color"
									class="visually-hidden"
									value={color.id}
									aria-label={colorName(color.value)}
									bind:group={draft.color}
								/>
								<span style:background={color.value}></span>
							</label>
						{/each}
						<AddColor onadd={(color: PaletteColor) => (draft.color = color.id)} />
					</div>
				</fieldset>

				<label class="check">
					<input type="checkbox" bind:checked={draft.important} />
					Important note
				</label>

				{#if reminderShown}
					<div class="field">
						<label for="{uid}-reminder">Reminder</label>
						<div class="row due">
							<input
								id="{uid}-reminder"
								type="datetime-local"
								bind:value={
									() => toInputValue(draft.remindAt),
									(value) => {
										draft.remindAt = fromInputValue(value);
										offerNotifications(draft.remindAt);
									}
								}
							/>
							<button type="button" class="button" onclick={removeReminder}>Remove reminder</button>
						</div>
					</div>
				{:else}
					<div class="row">
						<button type="button" class="button" onclick={addReminder}>
							<Bell size={16} /> Add reminder
						</button>
					</div>
				{/if}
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

	.adding {
		margin-top: 8px;
	}

	.title {
		width: 100%;
		font-size: calc(1.2 * var(--note-font-size));
		font-weight: 600;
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

	.check {
		display: flex;
		align-items: center;
		gap: 8px;
	}

	/* The field and its button are equally tall. */
	.due {
		align-items: stretch;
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
</style>
