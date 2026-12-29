import { parseMarkdown, stringifyMarkdown, walk } from './mdast.ts';

/** Note ↔ TODO conversion: all lists become checkbox lists or the other way round. */
export function toTaskLists(markdown: string): string {
	const tree = parseMarkdown(markdown);
	walk(tree, (node) => {
		if (node.type === 'list') node.ordered = false;
		if (node.type === 'listItem') node.checked ??= false;
	});
	return stringifyMarkdown(tree);
}

export function toPlainLists(markdown: string): string {
	const tree = parseMarkdown(markdown);
	walk(tree, (node) => {
		if (node.type === 'listItem') node.checked = null;
	});
	return stringifyMarkdown(tree);
}
