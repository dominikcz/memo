import { parseMarkdown, stringifyMarkdown, walk } from './mdast.ts';
import { parseTodo, serializeTodo } from './todo.ts';
import { extractDoneAt } from '../domain/reminder.ts';

/** Note ↔ TODO conversion: every paragraph becomes an item, or checkboxes become bullets. */
export function toTaskLists(markdown: string): string {
	const { items, media } = parseTodo(markdown);
	// Turning a note into a TODO list drops the formatting on purpose.
	return serializeTodo({ items: items.map((item) => ({ ...item, source: undefined })), media });
}

export function toPlainLists(markdown: string): string {
	const tree = parseMarkdown(markdown);
	walk(tree, (node) => {
		if (node.type === 'listItem') node.checked = null;
		// Without checkboxes the completion time means nothing.
		if (node.type === 'text' || node.type === 'html') {
			const { text, doneAt } = extractDoneAt(node.value);
			if (doneAt) node.value = text.trimEnd();
		}
	});
	return stringifyMarkdown(tree);
}
