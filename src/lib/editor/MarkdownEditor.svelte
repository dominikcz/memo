<script lang="ts">
	import { Editor } from '@tiptap/core';
	import type { EditorView } from '@tiptap/pm/view';
	import { untrack } from 'svelte';
	import type { Attachment } from 'svelte/attachments';
	import { fromInputValue, toInputValue } from '../domain/reminder.ts';
	import { attachmentUrl } from '../markdown/attachments.ts';
	import { docToMarkdown, markdownToDoc } from '../markdown/convert.ts';
	import type { PickedFile } from '../platform/types.ts';
	import { filePicker, saveAttachment } from '../platform/web.ts';
	import { notices } from '../state/notices.svelte.ts';
	import {
		indent,
		outdent,
		readToolbarState,
		setTaskAttribute,
		type ToolbarState
	} from './commands.ts';
	import EditorToolbar from './EditorToolbar.svelte';
	import { createTaskItem, MemoImage } from './node-views.ts';
	import { memoExtensions } from './schema.ts';

	interface Props {
		/** Initial content; later changes are reported by `onchange`. */
		value: string;
		todo: boolean;
		onchange: (markdown: string) => void;
		onattach: (id: string) => void;
	}

	let { value, todo, onchange, onattach }: Props = $props();

	let editor = $state.raw<Editor | null>(null);
	let toolbar = $state.raw<ToolbarState | null>(null);
	let reminder = $state.raw<{ position: number; value: string } | null>(null);

	const emptyTaskList = () => ({
		type: 'doc',
		content: [
			{ type: 'taskList', content: [{ type: 'taskItem', content: [{ type: 'paragraph' }] }] }
		]
	});

	/** Serializing a long document on every keystroke makes typing lag. */
	const SERIALIZE_DELAY = 300;
	let pending: ReturnType<typeof setTimeout> | undefined;

	/** Reports not yet serialized changes now; call before reading the Markdown. */
	export function flush() {
		if (pending === undefined) return;
		clearTimeout(pending);
		pending = undefined;
		if (editor) onchange(docToMarkdown(editor.getJSON()));
	}

	function scheduleChange() {
		clearTimeout(pending);
		pending = setTimeout(flush, SERIALIZE_DELAY);
	}

	export function setMarkdown(markdown: string, asTodo: boolean) {
		const content = asTodo && !markdown ? emptyTaskList() : markdownToDoc(markdown);
		editor?.commands.setContent(content, { emitUpdate: true });
		flush();
	}

	function openReminder(position: number) {
		const node = editor?.state.doc.nodeAt(position);
		if (node) reminder = { position, value: toInputValue(node.attrs.remindAt as string | null) };
	}

	function saveReminder(remindAt: string | null) {
		if (editor && reminder) setTaskAttribute(editor, 'remindAt', remindAt, reminder.position);
		reminder = null;
	}

	async function insertImage(picked: PickedFile) {
		const record = await saveAttachment(picked);
		onattach(record.id);
		editor
			?.chain()
			.focus()
			.insertContent({
				type: 'image',
				attrs: { src: attachmentUrl(record.id), alt: record.name.replace(/\.[^.]+$/, '') }
			})
			.run();
	}

	async function pickImage() {
		try {
			const picked = await filePicker.pick('image');
			if (picked) await insertImage(picked);
		} catch (error) {
			notices.error('Failed to attach the image', error);
		}
	}

	/** Pasted and dropped images become attachments, not base64. */
	function takeImages(files: FileList | undefined): boolean {
		const images = [...(files ?? [])].filter((file) => file.type.startsWith('image/'));
		if (!images.length) return false;
		void (async () => {
			try {
				for (const file of images) await insertImage({ file, handle: null });
			} catch (error) {
				notices.error('Failed to attach the image', error);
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
					taskItem: createTaskItem(openReminder),
					image: MemoImage
				}),
				content: todo && !value ? emptyTaskList() : markdownToDoc(value),
				editorProps: {
					attributes: { 'aria-label': 'Content', role: 'textbox', 'aria-multiline': 'true' },
					handlePaste: (_view: EditorView, event: ClipboardEvent) =>
						takeImages(event.clipboardData?.files),
					handleDrop: (_view: EditorView, event: DragEvent) => takeImages(event.dataTransfer?.files)
				},
				onTransaction: ({ editor: current }) => {
					toolbar = readToolbarState(current);
				},
				onUpdate: scheduleChange
			});
			editor = instance;
			toolbar = readToolbarState(instance);

			return () => {
				clearTimeout(pending);
				instance.destroy();
				editor = null;
			};
		});
</script>

<div class="editor">
	{#if editor && toolbar}
		<EditorToolbar {editor} state={toolbar} {todo} onimage={pickImage} onreminder={openReminder} />
	{/if}

	{#if reminder}
		<div class="reminder-panel" role="group" aria-label="Task due date">
			<label>
				Task due date
				<input type="datetime-local" bind:value={reminder.value} />
			</label>
			<button
				type="button"
				class="button primary"
				onclick={() => saveReminder(fromInputValue(reminder?.value ?? ''))}
			>
				Set
			</button>
			<button type="button" class="button" onclick={() => saveReminder(null)}>
				Remove due date
			</button>
		</div>
	{/if}

	<div class={['content', { todo }]} {@attach mountEditor} {@attach swipe}></div>
</div>

<style>
	.editor {
		border: 1px solid var(--border);
		border-radius: var(--radius);
		background: var(--surface);
	}

	.reminder-panel {
		display: flex;
		flex-wrap: wrap;
		align-items: end;
		gap: 8px;
		padding: 8px 12px;
		border-bottom: 1px solid var(--border);
	}

	.reminder-panel label {
		display: grid;
		gap: 4px;
	}

	.content :global {
		.ProseMirror {
			min-height: 12rem;
			padding: 14px 16px;
			outline: none;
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
			font-size: 0.75rem;
			cursor: pointer;
		}

		li[data-remind-at] > .task-content > p:first-child {
			padding-right: 9.5rem;
		}

		li[data-checked='true'] > .task-content > p {
			text-decoration: line-through;
			color: var(--muted);
		}
	}

	/* Done items at the bottom - visual only, the Markdown structure stays the same. */
	.content.todo :global {
		li[data-type='taskItem'][data-checked='true'] {
			order: 1;
		}

		/* Section header only at the top level, before the first done item. */
		.ProseMirror > [data-type='taskList'] {
			> li[data-checked='true']:not(li[data-checked='true'] ~ li) {
				flex-wrap: wrap;
			}

			> li[data-checked='true']:not(li[data-checked='true'] ~ li)::before {
				content: 'Done';
				flex-basis: 100%;
				margin-top: 8px;
				padding-top: 6px;
				border-top: 1px solid var(--border);
				color: var(--muted);
				font-size: 0.8rem;
				font-weight: 600;
			}
		}
	}
</style>
