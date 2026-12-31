<script lang="ts">
	import Bell from '@lucide/svelte/icons/bell';
	import Bold from '@lucide/svelte/icons/bold';
	import BetweenHorizontalEnd from '@lucide/svelte/icons/between-horizontal-end';
	import BetweenVerticalEnd from '@lucide/svelte/icons/between-vertical-end';
	import Grid2x2X from '@lucide/svelte/icons/grid-2x2-x';
	import Heading1 from '@lucide/svelte/icons/heading-1';
	import Heading2 from '@lucide/svelte/icons/heading-2';
	import IndentDecrease from '@lucide/svelte/icons/indent-decrease';
	import IndentIncrease from '@lucide/svelte/icons/indent-increase';
	import Italic from '@lucide/svelte/icons/italic';
	import List from '@lucide/svelte/icons/list';
	import ListOrdered from '@lucide/svelte/icons/list-ordered';
	import ListTodo from '@lucide/svelte/icons/list-todo';
	import Redo2 from '@lucide/svelte/icons/redo-2';
	import Star from '@lucide/svelte/icons/star';
	import Table from '@lucide/svelte/icons/table';
	import TableColumnsSplit from '@lucide/svelte/icons/table-columns-split';
	import TableRowsSplit from '@lucide/svelte/icons/table-rows-split';
	import Undo2 from '@lucide/svelte/icons/undo-2';
	import type { Editor } from '@tiptap/core';
	import type { MediaKind, PickedFile } from '../platform/types.ts';
	import { indent, outdent, setTaskAttribute, type ToolbarState } from './commands.ts';
	import MediaButtons from './MediaButtons.svelte';
	import ToolbarButton from './ToolbarButton.svelte';

	interface Props {
		editor: Editor;
		state: ToolbarState;
		onmedia: (kind: MediaKind) => void;
		onrecord: (kind: MediaKind, picked: PickedFile) => void;
		ondictate: (text: string) => void;
		onreminder: (position: number) => void;
	}

	let { editor, state, onmedia, onrecord, ondictate, onreminder }: Props = $props();

	const chain = () => editor.chain().focus();
</script>

<div class="toolbar" role="toolbar" aria-label="Formatting">
	<!-- Every button stays in place; what does not apply to the cursor position is disabled. -->
	<div class="toolbar-group">
		<ToolbarButton
			label="Bold"
			icon={Bold}
			pressed={state.bold}
			onclick={() => chain().toggleBold().run()}
		/>
		<ToolbarButton
			label="Italic"
			icon={Italic}
			pressed={state.italic}
			onclick={() => chain().toggleItalic().run()}
		/>
		<ToolbarButton
			label="Heading 1"
			icon={Heading1}
			pressed={state.heading1}
			onclick={() => chain().toggleHeading({ level: 1 }).run()}
		/>
		<ToolbarButton
			label="Heading 2"
			icon={Heading2}
			pressed={state.heading2}
			onclick={() => chain().toggleHeading({ level: 2 }).run()}
		/>
	</div>
	<div class="toolbar-group">
		<ToolbarButton
			label="Bulleted list"
			icon={List}
			pressed={state.bulletList}
			onclick={() => chain().toggleBulletList().run()}
		/>
		<ToolbarButton
			label="Numbered list"
			icon={ListOrdered}
			pressed={state.orderedList}
			onclick={() => chain().toggleOrderedList().run()}
		/>
		<ToolbarButton
			label="Task list"
			icon={ListTodo}
			pressed={state.taskList}
			onclick={() => chain().toggleTaskList().run()}
		/>
		<ToolbarButton
			label="Decrease indent"
			icon={IndentDecrease}
			disabled={!state.canOutdent}
			onclick={() => outdent(editor)}
		/>
		<ToolbarButton
			label="Increase indent"
			icon={IndentIncrease}
			disabled={!state.canIndent}
			onclick={() => indent(editor)}
		/>
	</div>
	<div class="toolbar-group">
		<MediaButtons onpick={onmedia} {onrecord} {ondictate} />
	</div>
	<div class="toolbar-group">
		<ToolbarButton
			label="Undo"
			icon={Undo2}
			disabled={!state.canUndo}
			onclick={() => chain().undo().run()}
		/>
		<ToolbarButton
			label="Redo"
			icon={Redo2}
			disabled={!state.canRedo}
			onclick={() => chain().redo().run()}
		/>
	</div>
	<div class="toolbar-group">
		<ToolbarButton
			label="Important task"
			icon={Star}
			pressed={state.important}
			filled={state.important}
			disabled={state.taskPosition === null}
			onclick={() => setTaskAttribute(editor, 'important', !state.important)}
		/>
		<ToolbarButton
			label="Task due date"
			icon={Bell}
			disabled={state.taskPosition === null}
			onclick={() => state.taskPosition !== null && onreminder(state.taskPosition)}
		/>
	</div>
	<div class="toolbar-group">
		<ToolbarButton
			label="Insert table"
			icon={Table}
			disabled={state.inTable}
			onclick={() => chain().insertTable({ rows: 3, cols: 2, withHeaderRow: true }).run()}
		/>
		<ToolbarButton
			label="Add row"
			icon={BetweenHorizontalEnd}
			disabled={!state.inTable}
			onclick={() => chain().addRowAfter().run()}
		/>
		<ToolbarButton
			label="Delete row"
			icon={TableRowsSplit}
			disabled={!state.inTable}
			onclick={() => chain().deleteRow().run()}
		/>
		<ToolbarButton
			label="Add column"
			icon={BetweenVerticalEnd}
			disabled={!state.inTable}
			onclick={() => chain().addColumnAfter().run()}
		/>
		<ToolbarButton
			label="Delete column"
			icon={TableColumnsSplit}
			disabled={!state.inTable}
			onclick={() => chain().deleteColumn().run()}
		/>
		<ToolbarButton
			label="Delete table"
			icon={Grid2x2X}
			disabled={!state.inTable}
			onclick={() => chain().deleteTable().run()}
		/>
	</div>
</div>

<style>
	.toolbar {
		background: var(--surface);
		border-radius: var(--radius) var(--radius) 0 0;
	}
</style>
