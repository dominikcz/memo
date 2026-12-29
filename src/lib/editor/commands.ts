/** List item operations: indentation, order, deletion and task attributes. */
import type { Editor } from '@tiptap/core';
import type { Node as ProseMirrorNode, ResolvedPos } from '@tiptap/pm/model';
import { TextSelection, type EditorState } from '@tiptap/pm/state';

interface Item {
	node: ProseMirrorNode;
	depth: number;
	start: number;
	$from: ResolvedPos;
}

/** The closest list item around the cursor. */
function currentItem(state: EditorState, types = ['taskItem', 'listItem']): Item | null {
	const { $from } = state.selection;
	for (let depth = $from.depth; depth > 0; depth--) {
		const node = $from.node(depth);
		if (types.includes(node.type.name)) return { node, depth, start: $from.before(depth), $from };
	}
	return null;
}

export const indent = (editor: Editor) => {
	const item = currentItem(editor.state);
	return !!item && editor.chain().focus().sinkListItem(item.node.type.name).run();
};

export const outdent = (editor: Editor) => {
	const item = currentItem(editor.state);
	return !!item && editor.chain().focus().liftListItem(item.node.type.name).run();
};

/**
 * Moves an item together with its subtasks. When done items are shown separately,
 * the neighbour is the closest item with the same state.
 */
export function moveItem(editor: Editor, direction: -1 | 1, separateDone: boolean): boolean {
	const item = currentItem(editor.state);
	if (!item) return false;
	const { node, depth, start, $from } = item;
	const parent = $from.node(depth - 1);
	let target = $from.index(depth - 1) + direction;
	while (
		separateDone &&
		target >= 0 &&
		target < parent.childCount &&
		!!parent.child(target).attrs.checked !== !!node.attrs.checked
	) {
		target += direction;
	}
	if (target < 0 || target >= parent.childCount) return false;

	let targetStart = $from.start(depth - 1);
	for (let i = 0; i < target; i++) targetStart += parent.child(i).nodeSize;

	const insertAt = direction < 0 ? targetStart : targetStart + parent.child(target).nodeSize;
	const tr = editor.state.tr.delete(start, start + node.nodeSize);
	const position = tr.mapping.map(insertAt);
	tr.insert(position, node);
	tr.setSelection(TextSelection.near(tr.doc.resolve(position + ($from.pos - start))));
	editor.view.dispatch(tr.scrollIntoView());
	editor.view.focus();
	return true;
}

export function deleteItem(editor: Editor): boolean {
	const item = currentItem(editor.state);
	if (!item) return false;
	const { node, depth, start, $from } = item;
	const onlyChild = $from.node(depth - 1).childCount === 1;
	const from = onlyChild ? $from.before(depth - 1) : start;
	const to = onlyChild ? $from.after(depth - 1) : start + node.nodeSize;
	const tr = editor.state.tr.delete(from, to);
	tr.setSelection(TextSelection.near(tr.doc.resolve(Math.min(from, tr.doc.content.size)), -1));
	editor.view.dispatch(tr.scrollIntoView());
	editor.view.focus();
	return true;
}

/** Changes only the task under the cursor - not its parents or the whole note. */
export function setTaskAttribute(
	editor: Editor,
	name: 'important' | 'remindAt',
	value: boolean | string | null,
	position = currentItem(editor.state, ['taskItem'])?.start
): boolean {
	if (position === undefined || editor.state.doc.nodeAt(position)?.type.name !== 'taskItem') {
		return false;
	}
	editor.view.dispatch(editor.state.tr.setNodeAttribute(position, name, value));
	editor.view.focus();
	return true;
}

/** Active only for a non-empty selection that is fully covered by the mark. */
function markActive(state: EditorState, name: 'bold' | 'italic'): boolean {
	const { from, to, empty } = state.selection;
	if (empty) return false;
	let hasText = false;
	let allMarked = true;
	state.doc.nodesBetween(from, to, (node) => {
		if (!node.isText) return;
		hasText = true;
		if (!state.schema.marks[name].isInSet(node.marks)) allMarked = false;
	});
	return hasText && allMarked;
}

export function readToolbarState(editor: Editor) {
	const task = currentItem(editor.state, ['taskItem']);
	const item = currentItem(editor.state);
	return {
		bold: markActive(editor.state, 'bold'),
		italic: markActive(editor.state, 'italic'),
		heading1: editor.isActive('heading', { level: 1 }),
		heading2: editor.isActive('heading', { level: 2 }),
		bulletList: item?.$from.node(item.depth - 1).type.name === 'bulletList',
		orderedList: item?.$from.node(item.depth - 1).type.name === 'orderedList',
		taskList: item?.node.type.name === 'taskItem',
		inTable: editor.isActive('table'),
		inItem: !!item,
		taskPosition: task?.start ?? null,
		important: !!task?.node.attrs.important,
		remindAt: (task?.node.attrs.remindAt as string | null | undefined) ?? null,
		canUndo: editor.can().undo(),
		canRedo: editor.can().redo(),
		canIndent: !!item && editor.can().sinkListItem(item.node.type.name),
		canOutdent: !!item && editor.can().liftListItem(item.node.type.name)
	};
}

export type ToolbarState = ReturnType<typeof readToolbarState>;
