<script lang="ts">
	import Check from '@lucide/svelte/icons/check';
	import ChevronDown from '@lucide/svelte/icons/chevron-down';
	import Paperclip from '@lucide/svelte/icons/paperclip';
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
		type NoteType
	} from '../domain/note.ts';
	import { fromInputValue, toInputValue } from '../domain/reminder.ts';
	import { attachmentRefs, attachmentUrl } from '../markdown/attachments.ts';
	import { docToMarkdown, markdownToDoc } from '../markdown/convert.ts';
	import { toPlainLists, toTaskLists } from '../markdown/lists.ts';
	import {
		attachmentStore,
		filePicker,
		mediaResolver,
		noteStore,
		saveAttachment
	} from '../platform/web.ts';
	import { canGoBack, closeView } from '../state/navigation.ts';
	import { noteList } from '../state/note-list.svelte.ts';
	import { notices } from '../state/notices.svelte.ts';
	import { deleteUnreferenced } from '../storage/cleanup.ts';
	import { allLabels } from '../domain/list.ts';
	import MediaItem from './MediaItem.svelte';
	import PageHeader from './PageHeader.svelte';

	/** The parent recreates the component for every note, so `note` never changes. */
	let { note }: { note: Note | null } = $props();

	const original = untrack(() => note);
	const initial: NoteDraft = original ? { ...original } : emptyDraft();
	/** Content after editor normalization - the reference point for “unsaved changes”. */
	const baseBody = docToMarkdown(markdownToDoc(initial.body));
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
	let saving = $state(false);
	let editorRef = $state.raw<{
		setMarkdown: (markdown: string, todo: boolean) => void;
		flush: () => void;
	}>();
	/** After saving or deleting there is nothing left to autosave. */
	let finished = false;
	let conversion: { before: string; after: string } | null = null;
	const addedAttachments: string[] = [];

	function dirty() {
		editorRef?.flush();
		return newLabel.trim() !== '' || JSON.stringify(draft) !== JSON.stringify(baseDraft);
	}

	const labelOptions = $derived(
		[...new Set([...allLabels(noteList.items ?? []), ...draft.labels])].sort((a, b) =>
			a.localeCompare(b, 'en')
		)
	);
	const media = $derived(attachmentRefs(draft.body).filter((ref) => !ref.image));

	if (browser) void noteList.refresh();

	const loadEditor = () => import('../editor/MarkdownEditor.svelte');

	function changeType(type: NoteType) {
		const wasTodo = draft.type === 'todo';
		draft.type = type;
		if (wasTodo === (type === 'todo')) return;

		editorRef?.flush();
		const before = draft.body;
		// Switching back without content changes restores the original, including “done” states.
		const after =
			conversion?.after === before
				? conversion.before
				: type === 'todo'
					? toTaskLists(before)
					: toPlainLists(before);
		conversion = { before, after };
		draft.body = after;
		editorRef?.setMarkdown(after, type === 'todo');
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

	async function attachMedia(kind: 'audio' | 'video') {
		try {
			const picked = await filePicker.pick(kind);
			if (!picked) return;
			const record = await saveAttachment(picked);
			addedAttachments.push(record.id);
			const link = `[${record.name.replace(/[[\]\\]/g, '\\$&')}](${attachmentUrl(record.id)})`;
			editorRef?.flush();
			draft.body = draft.body ? `${draft.body}\n\n${link}` : link;
			editorRef?.setMarkdown(draft.body, draft.type === 'todo');
		} catch (error) {
			notices.error('Failed to attach the file', error);
		}
	}

	const cleanUp = (ids: string[]) =>
		deleteUnreferenced(ids, noteStore, attachmentStore, mediaResolver).catch((error: unknown) =>
			notices.error('Failed to delete unused attachments', error)
		);

	/** The draft in the form in which it gets stored. */
	function readDraft(): NoteDraft {
		editorRef?.flush();
		addLabel();
		const data = normalizeDraft(pickDraft(draft));
		if (data.body === baseBody) data.body = initial.body;
		return data;
	}

	/** Returns `null` when storing failed; the failure has already been reported. */
	async function persist(data: NoteDraft): Promise<Note | null> {
		saving = true;
		const now = Date.now();
		const record: Note = {
			...data,
			id: original?.id ?? crypto.randomUUID(),
			createdAt: original?.createdAt ?? now,
			updatedAt: now
		};
		try {
			await noteStore.save(record);
		} catch (error) {
			notices.error('Failed to save the note', error);
			saving = false;
			return null;
		}
		finished = true;
		await cleanUp([...addedAttachments, ...attachmentRefs(initial.body).map((r) => r.id)]);
		return record;
	}

	/** A new note gets its own address so that “forward” does not open an empty form. */
	const showSavedAddress = (id: string) => goto(resolve('/note/[id]', { id }), { replace: true });

	async function save() {
		if (saving) return;
		const data = readDraft();
		if (!data.title && !data.body) {
			notices.error('Add a title or content before saving');
			return;
		}
		const record = await persist(data);
		if (!record) return;

		if (!original && canGoBack()) {
			await showSavedAddress(record.id);
			history.back();
		} else {
			await closeView();
		}
	}

	/** Saves and then repeats the navigation that was cancelled to make time for it. */
	async function saveAndLeave(data: NoteDraft, navigation: BeforeNavigate) {
		const delta = navigation.type === 'popstate' ? navigation.delta : undefined;
		const to = navigation.to?.url;
		// Cancelling Back makes the router step forward again; replay only after that finished.
		const restored = delta
			? new Promise((done) => addEventListener('popstate', done, { once: true }))
			: null;
		const record = await persist(data);
		if (!record) {
			if (!confirm('Saving failed. Leave and discard your changes?')) return;
			finished = true;
		}
		await restored;

		if (delta) {
			if (record && !original) await showSavedAddress(record.id);
			history.go(delta);
		} else if (to) {
			// The target comes from the cancelled navigation, so it is already resolved.
			// eslint-disable-next-line svelte/no-navigation-without-resolve
			await goto(to, { replace: true });
		}
	}

	async function remove() {
		if (!original || !confirm('Delete this note?')) return;
		try {
			await noteStore.delete(original.id);
		} catch (error) {
			notices.error('Failed to delete the note', error);
			return;
		}
		finished = true;
		await cleanUp([...addedAttachments, ...attachmentRefs(initial.body).map((r) => r.id)]);
		await closeView();
	}

	beforeNavigate((navigation) => {
		if (finished) return;
		if (saving) return navigation.cancel();
		if (!dirty()) return;
		// Closing the tab cannot wait for a save; the browser shows its own confirmation dialog.
		if (navigation.type === 'leave') return navigation.cancel();

		const data = readDraft();
		if (!original && isBlankDraft(data)) return;
		if (!data.title && !data.body) {
			if (!confirm('The note is empty and cannot be saved. Discard changes?')) navigation.cancel();
			return;
		}
		navigation.cancel();
		void saveAndLeave(data, navigation);
	});

	onDestroy(() => {
		if (!finished && addedAttachments.length) void cleanUp(addedAttachments);
	});

	function onkeydown(event: KeyboardEvent) {
		if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 's') {
			event.preventDefault();
			void save();
		}
	}
</script>

<svelte:window {onkeydown} />

<main class="page">
	<PageHeader title={original ? 'Edit note' : 'New note'} onback={closeView}>
		{#snippet actions()}
			{#if original}
				<button
					type="button"
					class="icon-button danger"
					aria-label="Delete note"
					title="Delete note"
					onclick={remove}
				>
					<Trash2 size={20} />
				</button>
			{/if}
			<button type="button" class="button primary" disabled={saving} onclick={save}>
				<Check size={18} /> Save
			</button>
		{/snippet}
	</PageHeader>

	<div class="form">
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

		{#await loadEditor()}
			<p class="muted">Loading editor…</p>
		{:then { default: MarkdownEditor }}
			<MarkdownEditor
				bind:this={editorRef}
				value={untrack(() => draft.body)}
				todo={draft.type === 'todo'}
				onchange={(markdown: string) => (draft.body = markdown)}
				onattach={(id: string) => addedAttachments.push(id)}
			/>
		{:catch error}
			<p role="alert">Failed to load the editor: {String(error)}</p>
		{/await}

		{#if draft.type === 'audio' || draft.type === 'video'}
			<button
				type="button"
				class="button attach"
				onclick={() => attachMedia(draft.type === 'audio' ? 'audio' : 'video')}
			>
				<Paperclip size={18} />
				{draft.type === 'audio' ? 'Add audio file' : 'Add video file'}
			</button>
		{/if}

		{#if media.length}
			<ul class="media" aria-label="Attached recordings">
				{#each media as ref (ref.id)}
					<MediaItem id={ref.id} name={ref.name} />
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
		font-size: 1.2rem;
		font-weight: 600;
	}

	.media {
		display: grid;
		gap: 12px;
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.attach,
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

	.swatch {
		display: grid;
		place-items: center;
		width: 32px;
		height: 32px;
		border: 2px solid transparent;
		border-radius: 50%;
		cursor: pointer;
	}

	.swatch span {
		width: 22px;
		height: 22px;
		border-radius: 50%;
	}

	.swatch:has(:checked) {
		border-color: var(--text);
	}

	.swatch:has(:focus-visible) {
		outline: 2px solid var(--accent);
	}
</style>
