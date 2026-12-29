<script lang="ts">
	import ArrowDown from '@lucide/svelte/icons/arrow-down';
	import ArrowUp from '@lucide/svelte/icons/arrow-up';
	import Bell from '@lucide/svelte/icons/bell';
	import Bold from '@lucide/svelte/icons/bold';
	import BetweenHorizontalEnd from '@lucide/svelte/icons/between-horizontal-end';
	import BetweenVerticalEnd from '@lucide/svelte/icons/between-vertical-end';
	import Grid2x2X from '@lucide/svelte/icons/grid-2x2-x';
	import Heading1 from '@lucide/svelte/icons/heading-1';
	import Heading2 from '@lucide/svelte/icons/heading-2';
	import ImagePlus from '@lucide/svelte/icons/image-plus';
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
	import Trash2 from '@lucide/svelte/icons/trash-2';
	import Undo2 from '@lucide/svelte/icons/undo-2';
	import type { Editor } from '@tiptap/core';
	import {
		deleteItem,
		indent,
		moveItem,
		outdent,
		setTaskAttribute,
		type ToolbarState
	} from './commands.ts';
	import ToolbarButton from './ToolbarButton.svelte';

	interface Props {
		editor: Editor;
		state: ToolbarState;
		todo: boolean;
		onimage: () => void;
		onreminder: (position: number) => void;
	}

	let { editor, state, todo, onimage, onreminder }: Props = $props();

	const chain = () => editor.chain().focus();
</script>

<div class="toolbar" role="toolbar" aria-label="Formatting">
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
	<span class="separator"></span>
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

	{#if todo || state.taskPosition !== null}
		<span class="separator"></span>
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
	{/if}
	{#if state.inItem}
		<ToolbarButton label="Move up" icon={ArrowUp} onclick={() => moveItem(editor, -1, todo)} />
		<ToolbarButton label="Move down" icon={ArrowDown} onclick={() => moveItem(editor, 1, todo)} />
		<ToolbarButton label="Delete item" icon={Trash2} onclick={() => deleteItem(editor)} />
	{/if}

	<span class="separator"></span>
	<ToolbarButton label="Insert image" icon={ImagePlus} onclick={onimage} />
	<ToolbarButton
		label="Insert table"
		icon={Table}
		disabled={state.inTable}
		onclick={() => chain().insertTable({ rows: 3, cols: 2, withHeaderRow: true }).run()}
	/>
	{#if state.inTable}
		<ToolbarButton
			label="Add row"
			icon={BetweenHorizontalEnd}
			onclick={() => chain().addRowAfter().run()}
		/>
		<ToolbarButton
			label="Delete row"
			icon={TableRowsSplit}
			onclick={() => chain().deleteRow().run()}
		/>
		<ToolbarButton
			label="Add column"
			icon={BetweenVerticalEnd}
			onclick={() => chain().addColumnAfter().run()}
		/>
		<ToolbarButton
			label="Delete column"
			icon={TableColumnsSplit}
			onclick={() => chain().deleteColumn().run()}
		/>
		<ToolbarButton
			label="Delete table"
			icon={Grid2x2X}
			onclick={() => chain().deleteTable().run()}
		/>
	{/if}

	<span class="separator"></span>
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

<style>
	.toolbar {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 2px;
		padding: 4px;
		border-bottom: 1px solid var(--border);
		background: var(--surface);
		border-radius: var(--radius) var(--radius) 0 0;
	}

	.separator {
		width: 1px;
		height: 20px;
		margin: 0 4px;
		background: var(--border);
	}
</style>
