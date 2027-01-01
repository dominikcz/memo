<script lang="ts">
	import { Editor } from '@tiptap/core';
	import type { EditorView } from '@tiptap/pm/view';
	import { onDestroy, untrack } from 'svelte';
	import type { Attachment } from 'svelte/attachments';
	import { docToMarkdown, markdownToDoc } from '../markdown/convert.ts';
	import type { TodoMedia } from '../markdown/todo.ts';
	import { m } from '../paraglide/messages.js';
	import type { MediaKind, PickedFile } from '../platform/types.ts';
	import { notices } from '../state/notices.svelte.ts';
	import { indent, outdent, readToolbarState, type ToolbarState } from './commands.ts';
	import { deferred } from './deferred.ts';
	import { spacing } from './dictation.ts';
	import EditorToolbar from './EditorToolbar.svelte';
	import { attach, imageFiles, pastedImages, pickAttachment } from './media.ts';
	import { createTaskItem, MemoImage, MemoRecording } from './node-views.ts';
	import ReminderPanel from './ReminderPanel.svelte';
	import { memoExtensions } from './schema.ts';

	interface Props {
		/** Initial content; later changes are reported by `onchange`. */
		value: string;
		onchange: (markdown: string) => void;
	}

	let { value, onchange }: Props = $props();

	let editor = $state.raw<Editor | null>(null);
	let toolbar = $state.raw<ToolbarState | null>(null);
	let reminder = $state.raw<{ id: number; position: number; value: string | null } | null>(null);
	let lastReminder = 0;

	const changes = deferred(() => editor && onchange(docToMarkdown(editor.getJSON())));
	export const flush = changes.flush;
	onDestroy(changes.cancel);

	function readReminder(id: number, position: number) {
		const node = editor?.state.doc.nodeAt(position);
		if (node?.type.name !== 'taskItem') return null;
		return { id, position, value: node.attrs.remindAt as string | null };
	}

	/** The panel takes the focus; giving it back to the text closes it. */
	function toggleReminder(position: number) {
		reminder = reminder?.position === position ? null : readReminder(++lastReminder, position);
	}

	function saveReminder(remindAt: string | null) {
		if (!editor || !reminder) return;
		editor.view.dispatch(editor.state.tr.setNodeAttribute(reminder.position, 'remindAt', remindAt));
	}

	function closeReminder() {
		reminder = null;
		editor?.view.focus();
	}

	/** Images go where the cursor is, recordings to the end. */
	function insert({ url, name, image }: TodoMedia) {
		if (!editor) return;
		if (image) {
			editor
				.chain()
				.focus()
				.insertContent({ type: 'image', attrs: { src: url, alt: name } })
				.run();
		} else {
			const { doc } = editor.state;
			const recording = { type: 'recording', attrs: { src: url, name } };
			// An empty line at the end is the place for it, not something to leave above it.
			const empty = doc.lastChild?.type.name === 'paragraph' && !doc.lastChild.content.size;
			editor
				.chain()
				.insertContentAt(
					doc.content.size - (empty ? 1 : 0),
					empty ? recording : { type: 'paragraph', content: [recording] }
				)
				.run();
			changes.flush();
		}
	}

	async function addMedia(kind: MediaKind) {
		const added = await pickAttachment(kind);
		if (added) insert(added);
	}

	async function addRecording(kind: MediaKind, picked: PickedFile) {
		try {
			insert(await attach(kind, picked));
		} catch (error) {
			notices.error(m['errors.attach_recording'](), error);
		}
	}

	function dictate(text: string) {
		if (!editor) return;
		const { doc, selection } = editor.state;
		const { from, to } = selection;
		const { lead, trail } = spacing(
			doc.textBetween(Math.max(0, from - 1), from),
			doc.textBetween(to, Math.min(doc.content.size, to + 1))
		);
		editor
			.chain()
			.focus()
			.insertContent({ type: 'text', text: lead + text + trail })
			.run();
		// The next phrase belongs before the space added after this one.
		if (trail) editor.commands.setTextSelection(editor.state.selection.from - trail.length);
	}

	/** Pasted and dropped images become attachments, not base64. */
	function takeImages(images: File[]): boolean {
		if (!images.length) return false;
		void (async () => {
			try {
				for (const file of images) {
					insert(await attach('image', { file, handle: null }));
				}
			} catch (error) {
				notices.error(m['errors.attach_image'](), error);
			}
		})();
		return true;
	}

	/** A swipe to the right creates a subtask, to the left removes the indentation. */
	const swipe: Attachment<HTMLElement> = (element) => {
		let start: { x: number; y: number; item: Element } | null = null;
		const down = (event: PointerEvent) => {
			const item = (event.target as Element).closest('li');
			start =
				event.pointerType === 'touch' && item ? { x: event.clientX, y: event.clientY, item } : null;
		};
		const up = (event: PointerEvent) => {
			if (!start || !editor) return;
			const dx = event.clientX - start.x;
			const dy = event.clientY - start.y;
			const paragraph = start.item.querySelector('p');
			start = null;
			if (!paragraph || Math.abs(dx) < 60 || Math.abs(dy) > 40) return;
			editor.commands.setTextSelection(editor.view.posAtDOM(paragraph, 0));
			if (dx > 0) indent(editor);
			else outdent(editor);
		};
		element.addEventListener('pointerdown', down);
		element.addEventListener('pointerup', up);
		return () => {
			element.removeEventListener('pointerdown', down);
			element.removeEventListener('pointerup', up);
		};
	};

	const mountEditor: Attachment<HTMLElement> = (element) =>
		untrack(() => {
			const instance = new Editor({
				element,
				extensions: memoExtensions({
					taskItem: createTaskItem(toggleReminder),
					image: MemoImage,
					recording: MemoRecording
				}),
				content: markdownToDoc(value),
				editorProps: {
					attributes: {
						'aria-label': m['editor.content'](),
						role: 'textbox',
						'aria-multiline': 'true'
					},
					handlePaste: (_view: EditorView, event: ClipboardEvent) =>
						takeImages(pastedImages(event.clipboardData)),
					handleDrop: (_view: EditorView, event: DragEvent) =>
						takeImages(imageFiles(event.dataTransfer?.files))
				},
				onTransaction: ({ editor: current, transaction }) => {
					toolbar = readToolbarState(current);
					if (reminder && transaction.docChanged) {
						reminder = readReminder(reminder.id, transaction.mapping.map(reminder.position));
					}
				},
				onFocus: () => {
					reminder = null;
				},
				onUpdate: changes.schedule
			});
			editor = instance;
			toolbar = readToolbarState(instance);

			return () => {
				changes.cancel();
				instance.destroy();
				editor = null;
			};
		});
</script>

<div class="editor">
	{#if editor && toolbar}
		<EditorToolbar
			{editor}
			state={toolbar}
			onmedia={addMedia}
			onrecord={addRecording}
			ondictate={dictate}
			onreminder={toggleReminder}
		/>
	{/if}

	{#if reminder}
		{#key reminder.id}
			<ReminderPanel value={reminder.value} onchange={saveReminder} onclose={closeReminder} />
		{/key}
	{/if}

	<div class="content" {@attach mountEditor} {@attach swipe}></div>
</div>

<style>
	.editor {
		border: 1px solid var(--border);
		border-radius: var(--radius);
		background: var(--surface);
	}

	.content :global {
		.ProseMirror {
			min-height: 12rem;
			padding: 14px 16px;
			outline: none;
			font-size: var(--note-font-size);
			overflow-wrap: anywhere;

			> * + * {
				margin-top: 0.6em;
			}
		}

		p,
		h1,
		h2,
		h3 {
			margin: 0;
		}

		ul,
		ol {
			padding-left: 1.5em;
			margin-block: 0;
		}

		a {
			color: var(--accent);
		}

		blockquote {
			margin-inline: 0;
			padding-left: 12px;
			border-left: 3px solid var(--border);
			color: var(--muted);
		}

		pre,
		code,
		[data-raw-html] {
			font-family: ui-monospace, monospace;
			font-size: 0.9em;
			background: var(--subtle);
			border-radius: 4px;
		}

		pre {
			padding: 8px 12px;
			white-space: pre-wrap;
		}

		[data-raw-html] {
			color: var(--muted);
			white-space: pre-wrap;
		}

		.tableWrapper {
			overflow-x: auto;
		}

		table {
			width: 100%;
			border-collapse: collapse;
		}

		th,
		td {
			min-width: 4rem;
			padding: 4px 8px;
			border: 1px solid var(--border);
			vertical-align: top;
		}

		th {
			background: var(--subtle);
			text-align: left;
		}

		.selectedCell {
			background: var(--accent-soft);
		}

		.memo-recording {
			display: block;

			ul {
				margin: 0;
				padding: 0;
				list-style: none;
			}
		}

		.memo-image img {
			display: inline-block;
			max-width: 100%;
			border-radius: 6px;
			vertical-align: bottom;
		}

		.ProseMirror-selectednode img {
			outline: 2px solid var(--accent);
		}

		.memo-image-error {
			color: var(--danger);
		}

		ul[data-type='taskList'],
		ol[data-type='taskList'] {
			display: flex;
			flex-direction: column;
			padding-left: 0;
			list-style: none;
		}

		li[data-type='taskItem'] {
			position: relative;
			display: flex;
			align-items: flex-start;
			gap: 6px;
			padding-block: 2px;
			touch-action: pan-y;

			ul[data-type='taskList'],
			ol[data-type='taskList'] {
				margin-top: 2px;
			}
		}

		.task-check {
			display: flex;
			align-items: center;
			height: 1.5em;
		}

		.task-check input {
			width: 1.05em;
			height: 1.05em;
			margin: 0;
			accent-color: var(--accent);
		}

		.task-star {
			display: flex;
			align-items: center;
			height: 1.5em;
			color: var(--star);

			svg {
				fill: currentColor;
			}
		}

		.task-star[hidden],
		.task-reminder[hidden] {
			display: none;
		}

		.task-content {
			flex: 1;
			min-width: 0;
		}

		.task-reminder {
			position: absolute;
			top: 2px;
			right: 0;
			display: inline-flex;
			align-items: center;
			gap: 4px;
			padding: 1px 8px;
			border: 1px solid var(--border);
			border-radius: 999px;
			background: var(--subtle);
			color: var(--muted);
			font: inherit;
			font-size: 0.75em;
			cursor: pointer;
		}

		li[data-remind-at] > .task-content > p:first-child {
			padding-right: 9.5em;
		}

		li[data-checked='true'] > .task-content > p {
			text-decoration: line-through;
			color: var(--muted);
		}
	}
</style>
