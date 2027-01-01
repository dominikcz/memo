<!-- A plain list editor for TODO notes: drag to reorder, swipe or Tab to nest, Enter adds. -->
<script lang="ts">
	import Bell from '@lucide/svelte/icons/bell';
	import ChevronRight from '@lucide/svelte/icons/chevron-right';
	import GripVertical from '@lucide/svelte/icons/grip-vertical';
	import Plus from '@lucide/svelte/icons/plus';
	import Redo2 from '@lucide/svelte/icons/redo-2';
	import Star from '@lucide/svelte/icons/star';
	import Trash2 from '@lucide/svelte/icons/trash-2';
	import Undo2 from '@lucide/svelte/icons/undo-2';
	import { onDestroy, tick, untrack } from 'svelte';
	import type { Attachment } from 'svelte/attachments';
	import MediaItem from '../components/MediaItem.svelte';
	import { formatDate } from '../domain/date-format.ts';
	import { formatDoneAt, parseDateTime } from '../domain/reminder.ts';
	import {
		arrangeItems,
		emptyItem,
		indentItem,
		itemBelow,
		moveAmongSiblings,
		moveItem,
		removeItem,
		subtreeEnd,
		type Arranged,
		type TodoItem
	} from '../domain/todo.ts';
	import { parseTodo, serializeTodo, type TodoMedia } from '../markdown/todo.ts';
	import { m } from '../paraglide/messages.js';
	import type { MediaKind, PickedFile } from '../platform/types.ts';
	import { dialogs } from '../state/dialogs.svelte.ts';
	import { notices } from '../state/notices.svelte.ts';
	import { dateStyle, settings } from '../state/settings.svelte.ts';
	import { deferred } from './deferred.ts';
	import { spacing } from './dictation.ts';
	import { attach, imageFiles, pastedImages, pickAttachment } from './media.ts';
	import MediaButtons from './MediaButtons.svelte';
	import ReminderPanel from './ReminderPanel.svelte';
	import ToolbarButton from './ToolbarButton.svelte';

	interface Props {
		/** Initial content; later changes are reported by `onchange`. */
		value: string;
		/** Offer an empty item when there is none yet; not for a list the user has emptied. */
		startWithItem?: boolean;
		/** A list to try the settings on: tasks can be checked, nothing else changes. */
		sample?: boolean;
		onchange?: (markdown: string) => void;
	}

	let { value, startWithItem = false, sample = false, onchange = () => {} }: Props = $props();

	type Row = TodoItem & {
		id: number;
		/** The done row this one was added under; keeps it next to that row on screen. */
		below?: number;
	};
	interface Snapshot {
		rows: Row[];
		media: TodoMedia[];
	}

	/** Width of one nesting level in pixels. */
	const INDENT = 28;

	let lastId = 0;
	const identify = (item: TodoItem): Row => ({ ...item, id: ++lastId });

	const initial = untrack(() => parseTodo(value));
	const startItems = initial.items.length || !untrack(() => startWithItem);
	let rows = $state.raw<Row[]>((startItems ? initial.items : [emptyItem()]).map(identify));
	let media = $state.raw<TodoMedia[]>(initial.media);
	let addButton = $state.raw<HTMLButtonElement>();
	let past = $state.raw<Snapshot[]>([]);
	let future = $state.raw<Snapshot[]>([]);
	let activeId = $state<number | null>(null);
	let reminderId = $state<number | null>(null);
	let drag = $state.raw<{ id: number; x: number; target: number; depth: number } | null>(null);
	/** Consecutive typing in one item is undone in one step. */
	let typing: { id: number; at: number } | null = null;

	/** Whether the row is shown among the done ones. */
	const sinks = (row: Row) =>
		row.checked ||
		(row.below !== undefined && rows.some((other) => other.id === row.below && other.checked));
	/** The part of the list the row belongs to; none when done items stay where they are. */
	const section = (row: Row) =>
		(settings.groupDone || settings.doneOrder !== 'inline') && sinks(row);
	const unpinned = (list: Row[], id: number) =>
		list.map((row) => (row.id === id ? { ...row, below: undefined } : row));

	type Entry =
		| { key: string | number; index: number; context: boolean }
		| { key: 'done'; index?: undefined; count: number };

	let showDone = $state(false);

	/** The rows in screen order, with the “Done” header where done items begin. */
	const entries = $derived.by((): Entry[] => {
		// An item added under a done one takes its place in the order of completion.
		const ranked = rows.map((row) =>
			row.below === undefined
				? row
				: { ...row, doneAt: rows.find((other) => other.id === row.below)?.doneAt ?? null }
		);
		const { open, done } = arrangeItems(
			ranked,
			{ order: settings.doneOrder, group: settings.groupDone },
			sinks
		);
		const toEntries = (part: Arranged[], name: string): Entry[] =>
			part.map(({ index, context }) => ({
				key: context ? `${name}-context-${rows[index].id}` : rows[index].id,
				index,
				context
			}));
		const list = toEntries(open, 'open');
		if (settings.groupDone) {
			const count = done.filter((entry) => !entry.context).length;
			if (!count) return list;
			return [...list, { key: 'done', count }, ...(showDone ? toEntries(done, 'done') : [])];
		}
		const first = open.findIndex(({ index }) => rows[index].depth === 0 && section(rows[index]));
		if (first >= 0) list.splice(first, 0, { key: 'done', count: 0 });
		return list;
	});
	/** Indexes of the rows that can be edited, in screen order. */
	const order = $derived(
		entries.flatMap((entry) => (entry.index !== undefined && !entry.context ? [entry.index] : []))
	);
	const active = $derived<Row | undefined>(rows.find((row) => row.id === activeId));
	const reminderRow = $derived<Row | undefined>(rows.find((row) => row.id === reminderId));

	const changes = deferred(() => onchange(serializeTodo({ items: rows, media })));
	export const flush = changes.flush;
	onDestroy(changes.cancel);

	function commit(nextRows: Row[], nextMedia = media, typedId?: number) {
		const merge = typedId !== undefined && typing?.id === typedId && Date.now() - typing.at < 1000;
		if (!merge) past = [...past, { rows, media }].slice(-100);
		typing = typedId === undefined ? null : { id: typedId, at: Date.now() };
		future = [];
		rows = nextRows;
		media = nextMedia;
		changes.schedule();
	}

	function restore(snapshot: Snapshot) {
		typing = null;
		rows = snapshot.rows;
		media = snapshot.media;
		changes.schedule();
	}

	function undo() {
		const previous = past.at(-1);
		if (!previous) return;
		past = past.slice(0, -1);
		future = [...future, { rows, media }];
		restore(previous);
	}

	function redo() {
		const next = future.at(-1);
		if (!next) return;
		future = future.slice(0, -1);
		past = [...past, { rows, media }];
		restore(next);
	}

	const inputs: Record<number, HTMLTextAreaElement> = {};
	const register =
		(id: number): Attachment<HTMLTextAreaElement> =>
		(element) => {
			inputs[id] = element;
		};

	async function focus(id: number) {
		await tick();
		inputs[id]?.focus();
	}

	const indexOf = (id: number) => rows.findIndex((row) => row.id === id);
	const change = (id: number, patch: Partial<Row>, typed = false) =>
		commit(
			rows.map((row) => (row.id === id ? { ...row, ...patch } : row)),
			media,
			typed ? id : undefined
		);

	/**
	 * Checks or unchecks a task, and on request its subtasks too. The time of completion is
	 * recorded whatever the order of done tasks, so that the order can be changed later.
	 */
	async function check(id: number, checked: boolean) {
		const subtasks = () => rows.slice(indexOf(id) + 1, subtreeEnd(rows, indexOf(id)));
		const all =
			subtasks().some((row) => row.checked !== checked) &&
			(await dialogs.ask({
				title: checked ? m['todo.ask_done']() : m['todo.ask_not_done'](),
				confirm: m['todo.mark_all'](),
				cancel: m['todo.only_this']()
			}));
		const targets = new Set([id, ...(all ? subtasks().map((row) => row.id) : [])]);
		const doneAt = checked ? formatDoneAt(new Date()) : null;
		// Subtasks already in the wanted state keep the time they were done.
		commit(
			rows.map((row) =>
				targets.has(row.id) && row.checked !== checked
					? { ...row, checked, below: undefined, doneAt }
					: row
			)
		);
	}

	/** Applies a tree operation that may refuse; keeps the cursor in the item. */
	function apply(result: Row[] | null, id: number): boolean {
		if (!result) return false;
		commit(unpinned(result, id));
		void focus(id);
		return true;
	}

	/** The panel takes the focus; giving it back to an item closes it. */
	const toggleReminder = (id: number | null) => (reminderId = reminderId === id ? null : id);

	function addBelow(id: number) {
		const index = indexOf(id);
		const current = rows[index];
		const row = identify(itemBelow(rows, index));
		// A new item under a done one would otherwise jump up to the open items.
		if (sinks(current) && row.depth === current.depth) {
			row.below = current.checked ? current.id : current.below;
		}
		commit(rows.toSpliced(index + 1, 0, row));
		void focus(row.id);
	}

	function addAtEnd() {
		const row = identify(emptyItem());
		commit([...rows, row]);
		void focus(row.id);
	}

	function remove(id: number) {
		const position = order.indexOf(indexOf(id));
		const previous = rows[order[position - 1]]?.id;
		const remaining = removeItem(rows, indexOf(id));
		commit(remaining);
		const next = previous ?? remaining[0]?.id;
		// With nothing left, keep the focus inside the editor so that Ctrl+Z still reaches it.
		if (next === undefined) addButton?.focus();
		else void focus(next);
	}

	function onkeydown(event: KeyboardEvent, row: Row) {
		if (sample || event.isComposing) return;
		const index = indexOf(row.id);
		const field = event.currentTarget as HTMLTextAreaElement;
		if (event.key === 'Enter') {
			event.preventDefault();
			addBelow(row.id);
		} else if (event.key === 'Tab') {
			// When nesting is impossible, Tab keeps moving the focus as usual.
			if (apply(indentItem(rows, index, event.shiftKey ? -1 : 1), row.id)) event.preventDefault();
		} else if (event.key === 'Backspace' && !row.text) {
			if (subtreeEnd(rows, index) > index + 1) return;
			event.preventDefault();
			remove(row.id);
		} else if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
			const direction = event.key === 'ArrowUp' ? -1 : 1;
			if (event.altKey) {
				event.preventDefault();
				apply(moveAmongSiblings(rows, index, direction, section), row.id);
			} else if (field.selectionStart === (direction < 0 ? 0 : field.value.length)) {
				const next = rows[order[order.indexOf(index) + direction]];
				if (!next) return;
				event.preventDefault();
				void focus(next.id);
			}
		}
	}

	function onshortcut(event: KeyboardEvent) {
		if (!(event.ctrlKey || event.metaKey)) return;
		const key = event.key.toLowerCase();
		if (key === 'z' || key === 'y') {
			event.preventDefault();
			if (key === 'y' || event.shiftKey) redo();
			else undo();
		}
	}

	/** A swipe to the right creates a subtask, to the left removes the indentation. */
	const swipe: Attachment<HTMLElement> = (element) => {
		let start: { x: number; y: number; id: number } | null = null;
		const down = (event: PointerEvent) => {
			const target = event.target as Element;
			const row = target.closest<HTMLElement>('[data-row]');
			start =
				event.pointerType === 'touch' && row && !target.closest('.handle')
					? { x: event.clientX, y: event.clientY, id: Number(row.dataset.row) }
					: null;
		};
		const up = (event: PointerEvent) => {
			if (sample || !start) return;
			const dx = event.clientX - start.x;
			const dy = event.clientY - start.y;
			const { id } = start;
			start = null;
			if (Math.abs(dx) < 60 || Math.abs(dy) > 40) return;
			const result = indentItem(rows, indexOf(id), dx > 0 ? 1 : -1);
			if (result) commit(unpinned(result, id));
		};
		element.addEventListener('pointerdown', down);
		element.addEventListener('pointerup', up);
		return () => {
			element.removeEventListener('pointerdown', down);
			element.removeEventListener('pointerup', up);
		};
	};

	let listElement = $state.raw<HTMLUListElement>();

	function startDrag(event: PointerEvent, row: Row) {
		event.preventDefault();
		(event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
		drag = { id: row.id, x: event.clientX, target: indexOf(row.id), depth: row.depth };
	}

	/** Finds where the dragged subtree would land: the gap under the pointer and the depth. */
	function moveDrag(event: PointerEvent) {
		if (!drag || !listElement) return;
		const index = indexOf(drag.id);
		const end = subtreeEnd(rows, index);
		const others = order.filter((i) => i < index || i >= end);
		let gap = 0;
		for (const i of others) {
			const element = listElement.querySelector(`[data-row="${rows[i].id}"]`)!;
			const box = element.getBoundingClientRect();
			if (event.clientY < box.top + box.height / 2) break;
			gap++;
		}
		const previous = others[gap - 1];
		const next = others[gap];
		const sameSection = next !== undefined && section(rows[next]) === section(rows[index]);
		const target =
			sameSection || previous === undefined ? (next ?? rows.length) : subtreeEnd(rows, previous);
		const depth = rows[index].depth + Math.round((event.clientX - drag.x) / INDENT);
		drag = { ...drag, target, depth };
	}

	function endDrag() {
		if (!drag) return;
		const { id } = drag;
		const result = moveItem(rows, indexOf(id), drag.target, drag.depth);
		drag = null;
		if (result) commit(unpinned(result, id));
	}

	/** Where to draw the drop line. */
	const drop = $derived.by(() => {
		if (!drag) return null;
		const id = drag.id;
		const result = moveItem(rows, indexOf(id), drag.target, drag.depth);
		const depth = (result ?? rows).find((row) => row.id === id)!.depth;
		return { before: rows[drag.target]?.id ?? null, depth };
	});

	async function addMedia(kind: MediaKind) {
		const added = await pickAttachment(kind);
		if (added) commit(rows, [...media, added]);
	}

	async function addRecording(kind: MediaKind, picked: PickedFile) {
		try {
			const added = await attach(kind, picked);
			commit(rows, [...media, added]);
		} catch (error) {
			notices.error(m['errors.attach_recording'](), error);
		}
	}

	/** Pasted and dropped images join the attached media. */
	function takeImages(event: Event, images: File[]) {
		if (sample || !images.length) return;
		event.preventDefault();
		void (async () => {
			try {
				for (const file of images) {
					const added = await attach('image', { file, handle: null });
					commit(rows, [...media, added]);
				}
			} catch (error) {
				notices.error(m['errors.attach_image'](), error);
			}
		})();
	}

	/** Works like typing in the item last edited: at its cursor, in place of the selection. */
	function dictate(text: string) {
		if (!active) {
			const row = identify({ ...emptyItem(), text });
			// A still empty list gets the phrase in its first item.
			commit(rows.length === 1 && !rows[0].text ? [row] : [...rows, row]);
			return;
		}
		// A hidden item, such as a collapsed done one, has no cursor to go by.
		const field = inputs[active.id]?.isConnected ? inputs[active.id] : undefined;
		const value = active.text;
		const start = field?.selectionStart ?? value.length;
		const end = field?.selectionEnd ?? value.length;
		const { lead, trail } = spacing(value.slice(0, start), value.slice(end));
		const phrase = lead + text + trail;
		// Written to the field at once: the next phrase may come before the list is redrawn.
		field?.setRangeText(phrase, start, end);
		const cursor = start + phrase.length - trail.length;
		field?.setSelectionRange(cursor, cursor);
		change(active.id, { text: value.slice(0, start) + phrase + value.slice(end) });
	}
</script>

<!-- The listeners catch events bubbling up from the fields and buttons inside. -->
<!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
<div
	class={['todo-editor', { sample }]}
	role="group"
	aria-label={sample ? m['todo.sample']() : m['todo.editor']()}
	onkeydown={onshortcut}
	onpaste={(event) => takeImages(event, pastedImages(event.clipboardData))}
	ondragover={(event) => event.preventDefault()}
	ondrop={(event) => takeImages(event, imageFiles(event.dataTransfer?.files))}
>
	{#if !sample}
		<div class="toolbar" role="toolbar" aria-label={m['toolbar.list_tools']()}>
			<div class="toolbar-group">
				<MediaButtons onpick={addMedia} onrecord={addRecording} ondictate={dictate} />
			</div>
			<div class="toolbar-group">
				<ToolbarButton
					label={m['common.undo']()}
					icon={Undo2}
					disabled={!past.length}
					onclick={undo}
				/>
				<ToolbarButton
					label={m['common.redo']()}
					icon={Redo2}
					disabled={!future.length}
					onclick={redo}
				/>
			</div>
			<div class="toolbar-group">
				<ToolbarButton
					label={m['toolbar.important_task']()}
					icon={Star}
					pressed={!!active?.important}
					filled={!!active?.important}
					disabled={!active}
					onclick={() => active && change(active.id, { important: !active.important })}
				/>
				<ToolbarButton
					label={m['toolbar.task_due_date']()}
					icon={Bell}
					disabled={!active}
					onclick={() => toggleReminder(activeId)}
				/>
			</div>
		</div>
	{/if}

	{#if reminderRow}
		{#key reminderRow.id}
			<ReminderPanel
				value={reminderRow.remindAt}
				onchange={(remindAt: string | null) => change(reminderRow.id, { remindAt }, true)}
				onclose={() => {
					void focus(reminderRow.id);
					reminderId = null;
				}}
			/>
		{/key}
	{/if}

	{#if media.length}
		<ul class="carousel" aria-label={m['media.label']()}>
			{#each media as item, index (item.url)}
				<MediaItem
					url={item.url}
					name={item.name}
					onremove={() => commit(rows, media.toSpliced(index, 1))}
				/>
			{/each}
		</ul>
	{/if}

	<ul class="items" aria-label={m['todo.tasks']()} bind:this={listElement} {@attach swipe}>
		{#each entries as entry (entry.key)}
			{#if entry.index === undefined}
				<li class="done-header">
					{#if settings.groupDone}
						<button type="button" aria-expanded={showDone} onclick={() => (showDone = !showDone)}>
							<ChevronRight size="1em" class={showDone ? 'open' : ''} />
							{m['todo.done_count']({ count: entry.count })}
						</button>
					{:else}
						{m['todo.done']()}
					{/if}
				</li>
			{:else if entry.context}
				{const parent = $derived(rows[entry.index])}
				<li
					class={['context', { checked: parent.checked }]}
					style:padding-left="{parent.depth * INDENT}px"
				>
					<span>{parent.text}</span>
				</li>
			{:else}
				{const row = $derived(rows[entry.index])}
				{#if drop && drop.before === row.id}
					<li class="drop-line" style:margin-left="{drop.depth * INDENT}px" aria-hidden="true"></li>
				{/if}
				<li
					class={['item', { checked: row.checked, dragged: drag?.id === row.id }]}
					data-row={row.id}
					data-depth={row.depth}
					style:padding-left="{row.depth * INDENT}px"
				>
					{#if !sample}
						<button
							type="button"
							class="handle"
							aria-label={m['todo.drag']()}
							title={m['todo.drag_hint']()}
							tabindex="-1"
							onpointerdown={(event) => startDrag(event, row)}
							onpointermove={moveDrag}
							onpointerup={endDrag}
							onpointercancel={() => (drag = null)}
						>
							<GripVertical size="1em" />
						</button>
					{/if}
					<input
						type="checkbox"
						aria-label={m['todo.done']()}
						checked={row.checked}
						onchange={(event) => check(row.id, event.currentTarget.checked)}
					/>
					{#if row.important}
						<span class="star" role="img" aria-label={m['todo.important']()}>
							<Star size="0.95em" fill="currentColor" />
						</span>
					{/if}
					<div class="grow" data-value={row.text}>
						<textarea
							rows="1"
							aria-label={m['todo.task']()}
							placeholder={m['todo.placeholder']()}
							value={row.text}
							readonly={sample}
							{@attach register(row.id)}
							oninput={(event) =>
								change(row.id, { text: event.currentTarget.value.replace(/\n/g, ' ') }, true)}
							onfocus={() => {
								activeId = row.id;
								reminderId = null;
							}}
							onkeydown={(event) => onkeydown(event, row)}></textarea>
					</div>
					{#if row.remindAt}
						<button type="button" class="due" onclick={() => toggleReminder(row.id)}>
							<Bell size="1em" />
							{formatDate(parseDateTime(row.remindAt), dateStyle(), { withTime: true })}
						</button>
					{/if}
					{#if !sample}
						<button
							type="button"
							class="icon-button delete"
							aria-label={m['todo.delete_item']()}
							title={m['todo.delete_item']()}
							onclick={() => remove(row.id)}
						>
							<Trash2 size="1em" />
						</button>
					{/if}
				</li>
			{/if}
		{/each}
		{#if drop && drop.before === null}
			<li class="drop-line" style:margin-left="{drop.depth * INDENT}px" aria-hidden="true"></li>
		{/if}
	</ul>

	{#if !sample}
		<button type="button" class="add" bind:this={addButton} onclick={addAtEnd}>
			<Plus size="1em" />
			{m['todo.add_item']()}
		</button>
	{/if}
</div>

<style>
	.todo-editor {
		border: 1px solid var(--border);
		border-radius: var(--radius);
		background: var(--surface);
	}

	/* The text of the list follows the size chosen for notes; the toolbar does not. */
	.carousel,
	.items,
	.add {
		font-size: var(--note-font-size);
	}

	.carousel {
		display: flex;
		gap: 12px;
		margin: 0;
		padding: 12px;
		overflow-x: auto;
		border-bottom: 1px solid var(--border);
		list-style: none;
		scroll-snap-type: x mandatory;
	}

	.carousel :global(li) {
		flex: none;
		width: min(15rem, 80%);
		scroll-snap-align: start;
	}

	.items {
		margin: 0;
		padding: 8px 8px 0;
		list-style: none;
	}

	.item {
		display: flex;
		align-items: flex-start;
		gap: 6px;
		padding-block: 1px;
		touch-action: pan-y;
	}

	.dragged {
		opacity: 0.4;
	}

	.drop-line {
		height: 2px;
		background: var(--accent);
		border-radius: 1px;
	}

	.handle {
		display: flex;
		align-items: center;
		/* The height of one line of text, like the star and the delete button. */
		height: calc(1.5em + 8px);
		padding: 0 2px;
		border: 0;
		background: none;
		color: var(--muted);
		cursor: grab;
		touch-action: none;
	}

	input[type='checkbox'] {
		flex: none;
		width: 1.1em;
		height: 1.1em;
		margin: calc(0.2em + 4px) 0 0;
	}

	.sample .items {
		padding-block: 8px;
	}

	.sample input[type='checkbox'] {
		cursor: pointer;
	}

	.star {
		display: flex;
		align-items: center;
		height: calc(1.5em + 8px);
		color: var(--star);
	}

	/* The hidden copy of the text gives the textarea its height. */
	.grow {
		display: grid;
		flex: 1;
		min-width: 0;
	}

	.grow::after {
		content: attr(data-value) ' ';
		visibility: hidden;
		white-space: pre-wrap;
	}

	.grow::after,
	textarea {
		grid-area: 1 / 1;
		padding: 4px 2px;
		overflow-wrap: anywhere;
	}

	textarea {
		overflow: hidden;
		border: 0;
		background: transparent;
		font: inherit;
		line-height: inherit;
		resize: none;
	}

	textarea:focus-visible {
		outline: 0;
		box-shadow: 0 1px 0 var(--accent);
	}

	.checked textarea {
		color: var(--muted);
		text-decoration: line-through;
	}

	.due {
		display: inline-flex;
		align-items: center;
		gap: 4px;
		margin-top: 0.3rem;
		padding: 1px 8px;
		border: 1px solid var(--border);
		border-radius: 999px;
		background: var(--subtle);
		color: var(--muted);
		font-size: 0.75em;
		white-space: nowrap;
		cursor: pointer;
	}

	.delete {
		width: calc(1.5em + 8px);
		height: calc(1.5em + 8px);
		color: var(--muted);
	}

	.done-header {
		margin-top: 8px;
		padding-top: 6px;
		border-top: 1px solid var(--border);
		color: var(--muted);
		font-size: 0.8em;
		font-weight: 600;
	}

	.done-header button {
		display: flex;
		align-items: center;
		gap: 4px;
		padding: 2px 0;
		border: 0;
		background: none;
		color: inherit;
		font-weight: inherit;
		cursor: pointer;
	}

	.done-header :global(svg.open) {
		rotate: 90deg;
	}

	/* A parent repeated in the other part of the list, lined up with the text of the items. */
	.context span {
		display: block;
		padding: 4px 0 4px calc(2.1em + 18px);
		color: var(--muted);
		font-style: italic;
		overflow-wrap: anywhere;
	}

	.sample .context span {
		padding-left: calc(1.1em + 8px);
	}

	.context.checked span {
		text-decoration: line-through;
	}

	.add {
		display: flex;
		align-items: center;
		gap: 8px;
		width: 100%;
		padding: 10px 16px 14px;
		border: 0;
		background: none;
		color: var(--accent);
		cursor: pointer;
	}
</style>
