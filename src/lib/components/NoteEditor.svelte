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
	import Undo2 from '@lucide/svelte/icons/undo-2';
	import { beforeNavigate, goto } from '$app/navigation';
	import type { BeforeNavigate } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { browser } from '$app/env';
	import { onDestroy, tick, untrack } from 'svelte';
	import {
		emptyDraft,
		isBlankDraft,
		normalizeDraft,
		NOTE_TYPES,
		type Note,
		type NoteDraft,
		type NoteStatus,
		type NoteType
	} from '../domain/note.ts';
	import { suggestedDue } from '../domain/reminder.ts';
	import type { PaletteColor } from '../domain/palette.ts';
	import TodoEditor from '../editor/TodoEditor.svelte';
	import { deferred } from '../editor/deferred.ts';
	import { docToMarkdown, markdownToDoc } from '../markdown/convert.ts';
	import { toPlainLists, toTaskLists } from '../markdown/lists.ts';
	import { parseTodo, serializeTodo } from '../markdown/todo.ts';
	import { colorName, formatLocale } from '../i18n.ts';
	import { m } from '../paraglide/messages.js';
	import { platform } from '../platform/registry.ts';
	import { closeView, replaceAddress } from '../state/navigation.ts';
	import { dialogs } from '../state/dialogs.svelte.ts';
	import { noteList } from '../state/note-list.svelte.ts';
	import { notices } from '../state/notices.svelte.ts';
	import { notificationOffer } from '../state/reminders.ts';
	import { settings } from '../state/settings.svelte.ts';
	import { copyFormatted, exportToFiles, share } from '../state/transfer.ts';
	import { offerUndo } from '../state/undo.ts';
	import { deleteForever, duplicate, setStatus as setNoteStatus } from '../storage/note-actions.ts';
	import { noteWriter } from '../storage/note-writer.ts';
	import { allLabels } from '../domain/list.ts';
	import AddColor from './AddColor.svelte';
	import AddLabel from './AddLabel.svelte';
	import DropdownMenu from './DropdownMenu.svelte';
	import DueInput from './DueInput.svelte';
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
	let offerNotifications = notificationOffer();

	/** With a date filled in already, the picker of the system opens with it selected. */
	function addReminder() {
		draft.remindAt = suggestedDue();
		reminderShown = true;
		offerNotifications = notificationOffer();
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
	/** What was there before the type was changed, kept even when it is edited or changed again. */
	let replaced = $state.raw<{ type: NoteType; body: string } | null>(null);
	/** Something has been written since. */
	let rewritten = false;
	/** Editors read the content once, so each return to an earlier one needs a new editor. */
	let returns = $state(0);
	let typeField = $state.raw<HTMLFieldSetElement>();

	const writer = noteWriter(platform().notes, original);
	/** The draft as last written; anything else still has to be saved. */
	let savedSnapshot = JSON.stringify(baseDraft);
	const autosave = deferred(() => void store(), 500);
	/** Set once nothing may be written anymore: the note is deleted or the changes dropped. */
	let done = false;
	let leaving = false;
	let readdressing = false;

	const labelOptions = $derived(
		allLabels(noteList.items ?? [], formatLocale(), [...settings.labels, ...draft.labels])
	);

	if (browser) void noteList.refresh();
	// Undoing an earlier change now would be overwritten by the next save.
	if (original) notices.forget(original.id);

	const loadEditor = () => import('../editor/MarkdownEditor.svelte');

	function changeType(type: NoteType) {
		if (type === draft.type) return;
		editorRef?.flush();
		const before = draft.body;
		const untouched = conversion?.after === before;
		// Switching back without content changes restores the original, formatting included.
		const after =
			conversion && untouched
				? conversion.before
				: type === 'todo'
					? toTaskLists(before)
					: toPlainLists(before);
		// An edit in the original type makes that the content to return to.
		if (before.trim() && (!replaced || (!untouched && draft.type === replaced.type))) {
			replaced = { type: draft.type, body: before };
			rewritten = false;
		} else if (!untouched) {
			rewritten = true;
		}
		if (replaced?.type === type && replaced.body === after) replaced = null;
		conversion = { before, after };
		draft.body = after;
		draft.type = type;
	}

	async function undoType() {
		editorRef?.flush();
		if (
			(rewritten || conversion?.after !== draft.body) &&
			!(await dialogs.ask({
				title: m['editor.ask_undo_type'](),
				message: m['editor.ask_undo_type_hint'](),
				confirm: m['editor.undo_type'](),
				danger: true
			}))
		) {
			return;
		}
		if (!replaced) return;
		({ type: draft.type, body: draft.body } = replaced);
		replaced = null;
		conversion = null;
		returns++;
		// The button that had the focus is gone.
		await tick();
		typeField?.querySelector<HTMLElement>(':checked')?.focus();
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
			notices.error(m['errors.save_note'](), error);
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
					notices.error(m['errors.delete_empty_note'](), error);
					return false;
				}
			);
		} else {
			saved = await store();
		}
		if (
			!saved &&
			!(await dialogs.ask({
				title: m['editor.ask_discard'](),
				message: m['editor.ask_discard_hint'](),
				confirm: m['editor.discard'](),
				cancel: m['editor.stay'](),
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
			notices.info(m['editor.duplicated']());
		} catch (error) {
			notices.error(m['errors.duplicate_note'](), error);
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
		if (!(await setStatus({ archived }, m['errors.archive_note']()))) return;
		// Here the button that takes it back stays at hand.
		if (!archived) return void notices.info(m['editor.unarchived']());
		const id = writer.note!.id;
		noteList.preview([id], (note) => ({ ...note, archived }));
		await closeView();
		offerUndo(
			m['editor.archived'](),
			() => setNoteStatus(platform().notes, [id], { archived: false }),
			[id]
		);
	}

	async function restore() {
		if (await setStatus({ deletedAt: null }, m['errors.restore_note']())) {
			notices.info(m['editor.restored']());
		}
	}

	async function remove() {
		if (settings.useTrash && kept.deletedAt === null) {
			const agreed = await dialogs.ask({
				title: m['editor.ask_trash'](),
				confirm: m['actions.move_to_trash'](),
				danger: true
			});
			if (!agreed) return;
			if (await setStatus({ deletedAt: Date.now() }, m['errors.delete_note']())) {
				const id = writer.note!.id;
				noteList.preview([id], () => null);
				await closeView();
				offerUndo(
					m['editor.trashed'](),
					() => setNoteStatus(platform().notes, [id], { deletedAt: null }),
					[id]
				);
			}
			return;
		}
		const agreed = await dialogs.ask({
			title: m['editor.ask_delete'](),
			message: m['editor.ask_delete_hint'](),
			confirm: m['common.delete'](),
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
			notices.error(m['errors.delete_note'](), error);
			return;
		}
		noteList.preview([id], () => null);
		await closeView();
		offerUndo(m['editor.deleted'](), undo, [id]);
	}

	type Action = 'share' | 'copy' | 'export' | 'duplicate' | 'restore' | 'archive' | 'delete';

	/** The menu of the header; what can be done depends on where the note is. */
	const noteActions = $derived<MenuItem<Action>[]>([
		{ value: 'share', label: m['actions.share'](), icon: Share2 },
		{ value: 'copy', label: m['actions.copy_formatted'](), icon: ClipboardType },
		{ value: 'export', label: m['actions.export'](), icon: Download },
		{ value: 'duplicate', label: m['actions.duplicate'](), icon: Copy },
		kept.deletedAt !== null
			? { value: 'restore', label: m['actions.restore_from_trash'](), icon: RotateCcw }
			: kept.archived
				? { value: 'archive', label: m['actions.unarchive'](), icon: ArchiveRestore }
				: { value: 'archive', label: m['actions.archive'](), icon: Archive },
		{
			value: 'delete',
			label: kept.deletedAt === null ? m['actions.delete']() : m['actions.delete_permanently'](),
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
			notices.info(m['editor.stop_recording_first']());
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

	onDestroy(autosave.cancel);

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
	<PageHeader
		title={stored ? m['editor.edit_title']() : m['editor.new_title']()}
		onback={closeView}
	>
		{#snippet actions()}
			<span class="save-status muted" role="status">
				{#if status === 'saving'}{m['editor.saving']()}{:else if status === 'saved'}{m[
						'common.saved'
					]()}{:else if status}{m['editor.not_saved']()}{/if}
			</span>
			<DropdownMenu
				label={m['actions.more']()}
				menuLabel={m['actions.more']()}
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
				<span>{m['editor.in_trash']()}</span>
				<button type="button" class="button" onclick={restore}>{m['actions.restore']()}</button>
			</div>
		{:else if kept.archived}
			<div class="banner">
				<span>{m['editor.in_archive']()}</span>
				<button type="button" class="button" onclick={toggleArchived}>
					{m['actions.unarchive']()}
				</button>
			</div>
		{/if}

		<fieldset class="types" bind:this={typeField}>
			<legend class="visually-hidden">{m['editor.note_type']()}</legend>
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
					{m[`notes.type.${type}`]()}
				</label>
			{/each}
			{#if replaced}
				<button type="button" class="button undo" onclick={undoType}>
					<Undo2 size={16} />
					{m['editor.undo_type']()}
				</button>
			{/if}
		</fieldset>

		<input
			class="title"
			type="text"
			placeholder={m['editor.title']()}
			aria-label={m['editor.title']()}
			bind:value={draft.title}
		/>

		{#key returns}
			{#if draft.type === 'todo'}
				<TodoEditor
					bind:this={editorRef}
					value={untrack(() => draft.body)}
					startWithItem={original?.type !== 'todo'}
					onchange={(markdown: string) => (draft.body = markdown)}
				/>
			{:else}
				{#await loadEditor()}
					<p class="muted">{m['editor.loading']()}</p>
				{:then { default: MarkdownEditor }}
					<MarkdownEditor
						bind:this={editorRef}
						value={untrack(() => draft.body)}
						onchange={(markdown: string) => (draft.body = markdown)}
					/>
				{:catch error}
					<p role="alert">{m['errors.load_editor']({ reason: String(error) })}</p>
				{/await}
			{/if}
		{/key}

		<button
			type="button"
			class="button toggle"
			aria-expanded={advanced}
			aria-controls="advanced"
			onclick={() => (advanced = !advanced)}
		>
			<ChevronDown size={18} class={advanced ? 'open' : ''} />
			{m['editor.advanced']()}
		</button>

		{#if advanced}
			<div id="advanced" class="advanced">
				<fieldset>
					<legend>{m['common.labels']()}</legend>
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
					<legend>{m['editor.color']()}</legend>
					<div class="row">
						<label class="chip">
							<input type="radio" name="color" value={null} bind:group={draft.color} />
							{m['editor.no_color']()}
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
					{m['editor.important']()}
				</label>

				{#if reminderShown}
					<div class="field">
						<label for="{uid}-reminder">{m['editor.reminder']()}</label>
						<div class="row due">
							<DueInput
								id="{uid}-reminder"
								value={draft.remindAt}
								onchange={(remindAt: string | null) => {
									draft.remindAt = remindAt;
									offerNotifications(remindAt);
								}}
							/>
							<button type="button" class="button" onclick={removeReminder}>
								{m['editor.remove_reminder']()}
							</button>
						</div>
					</div>
				{:else}
					<div class="row">
						<button type="button" class="button" onclick={addReminder}>
							<Bell size={16} />
							{m['editor.add_reminder']()}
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
		/* A wide table scrolls in its place instead of widening the page. */
		grid-template-columns: minmax(0, 1fr);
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

	/* As tall as the types beside it. */
	.undo {
		padding: 4px 10px;
		font-size: 0.875rem;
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
