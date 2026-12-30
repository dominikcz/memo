import type { ListItem, Nodes, PhrasingContent, Root } from 'mdast';
import { fromMarkdown } from 'mdast-util-from-markdown';
import {
	gfmAutolinkLiteralFromMarkdown,
	gfmAutolinkLiteralToMarkdown
} from 'mdast-util-gfm-autolink-literal';
import {
	gfmStrikethroughFromMarkdown,
	gfmStrikethroughToMarkdown
} from 'mdast-util-gfm-strikethrough';
import { gfmTableFromMarkdown, gfmTableToMarkdown } from 'mdast-util-gfm-table';
import {
	gfmTaskListItemFromMarkdown,
	gfmTaskListItemToMarkdown
} from 'mdast-util-gfm-task-list-item';
import { toMarkdown } from 'mdast-util-to-markdown';
import { gfmAutolinkLiteral } from 'micromark-extension-gfm-autolink-literal';
import { gfmStrikethrough } from 'micromark-extension-gfm-strikethrough';
import { gfmTable } from 'micromark-extension-gfm-table';
import { gfmTaskListItem } from 'micromark-extension-gfm-task-list-item';
import { DONE_MARKER, REMINDER_MARKER } from '../domain/reminder.ts';

/** Stands in for the content of an empty task so the serializer does not drop the checkbox. */
const EMPTY_TASK = '\uE000';

export function parseMarkdown(markdown: string): Root {
	const tree = fromMarkdown(markdown, {
		extensions: [gfmTable(), gfmTaskListItem(), gfmStrikethrough(), gfmAutolinkLiteral()],
		mdastExtensions: [
			gfmTableFromMarkdown(),
			gfmTaskListItemFromMarkdown(),
			gfmStrikethroughFromMarkdown(),
			gfmAutolinkLiteralFromMarkdown()
		]
	});
	walk(tree, (node) => {
		if (node.type === 'listItem') recognizeEmptyTask(node, markdown);
	});
	return tree;
}

export function walk(node: Nodes, visit: (node: Nodes) => void): void {
	visit(node);
	if ('children' in node) for (const child of node.children) walk(child, visit);
}

/** GFM does not treat `- [ ]` without content as a task, but we must keep the empty checkbox. */
function recognizeEmptyTask(item: ListItem, source: string) {
	if (typeof item.checked === 'boolean') return;
	const [first] = item.children;
	if (first?.type !== 'paragraph' || first.children.length !== 1) return;
	const [text] = first.children;
	const offset = first.position?.start.offset;
	if (text.type !== 'text' || offset === undefined || source[offset] !== '[') return;
	const match = /^\[([ xX])\]$/.exec(text.value);
	if (!match) return;
	item.checked = match[1] !== ' ';
	first.children = [];
}

/** Due date and completion markers must be written verbatim, without `\[` escapes. */
const MARKERS = new RegExp(`${REMINDER_MARKER.source}|${DONE_MARKER.source}`, 'g');

function keepMarkersVerbatim(children: PhrasingContent[]): PhrasingContent[] {
	return children.flatMap((child): PhrasingContent[] => {
		if (child.type !== 'text') return [child];
		const parts: PhrasingContent[] = [];
		let last = 0;
		for (const match of child.value.matchAll(MARKERS)) {
			if (match.index > last)
				parts.push({ type: 'text', value: child.value.slice(last, match.index) });
			parts.push({ type: 'html', value: match[0] });
			last = match.index + match[0].length;
		}
		if (last === 0) return [child];
		if (last < child.value.length) parts.push({ type: 'text', value: child.value.slice(last) });
		return parts;
	});
}

export function stringifyMarkdown(tree: Root): string {
	const copy = structuredClone(tree);
	walk(copy, (node) => {
		if (node.type === 'paragraph' || node.type === 'heading') {
			node.children = keepMarkersVerbatim(node.children);
		}
		if (node.type === 'listItem' && typeof node.checked === 'boolean') {
			if (node.children[0]?.type !== 'paragraph') {
				node.children.unshift({ type: 'paragraph', children: [] });
			}
			const paragraph = node.children[0];
			if (paragraph.type === 'paragraph' && paragraph.children.length === 0) {
				paragraph.children = [{ type: 'html', value: EMPTY_TASK }];
			}
		}
	});
	return toMarkdown(copy, {
		bullet: '-',
		emphasis: '*',
		strong: '*',
		fences: true,
		rule: '-',
		listItemIndent: 'one',
		extensions: [
			gfmTableToMarkdown(),
			gfmTaskListItemToMarkdown(),
			gfmStrikethroughToMarkdown(),
			gfmAutolinkLiteralToMarkdown()
		]
	})
		.replaceAll(` ${EMPTY_TASK}`, '')
		.replaceAll(EMPTY_TASK, '')
		.trimEnd();
}
