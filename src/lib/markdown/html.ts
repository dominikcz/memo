/** Notes as formatted text, for pasting into mail and documents. */
import type { Nodes, Root } from 'mdast';
import { micromark } from 'micromark';
import {
	gfmAutolinkLiteral,
	gfmAutolinkLiteralHtml
} from 'micromark-extension-gfm-autolink-literal';
import { gfmStrikethrough, gfmStrikethroughHtml } from 'micromark-extension-gfm-strikethrough';
import { gfmTable, gfmTableHtml } from 'micromark-extension-gfm-table';
import type { Note } from '../domain/note.ts';
import { parseDateTime, REMINDER_MARKER } from '../domain/reminder.ts';
import { attachmentId } from './attachments.ts';
import { shareMarkdown } from './export.ts';
import { parseMarkdown, stringifyMarkdown, walk } from './mdast.ts';

/** Attachments do not come along, and due dates are written for a reader. */
function forReader(tree: Root, formatDue: (due: Date) => string) {
	const readable = (node: Nodes): Nodes => {
		if ((node.type === 'image' || node.type === 'link') && attachmentId(node.url)) {
			let name = node.type === 'image' ? (node.alt ?? '') : '';
			if (node.type === 'link')
				walk(node, (child) => child.type === 'text' && (name += child.value));
			return { type: 'text', value: `📎 ${name || 'attachment'}` };
		}
		if (node.type === 'text') {
			const value = node.value.replace(
				REMINDER_MARKER,
				(_marker, date: string, time: string) =>
					`(due ${formatDue(parseDateTime(`${date} ${time}`))})`
			);
			return { ...node, value };
		}
		return node;
	};
	walk(tree, (node) => {
		if ('children' in node) node.children = node.children.map(readable) as typeof node.children;
		// Mail drops checkboxes, but not the characters that look like them.
		if (node.type === 'listItem' && typeof node.checked === 'boolean') {
			const box = node.checked ? '☑ ' : '☐ ';
			const [first] = node.children;
			if (first?.type === 'paragraph') first.children.unshift({ type: 'text', value: box });
			else node.children.unshift({ type: 'paragraph', children: [{ type: 'text', value: box }] });
			node.checked = null;
		}
	});
}

function noteHtml(note: Note, formatDue: (due: Date) => string): string {
	const tree = parseMarkdown(shareMarkdown(note, new Map()));
	forReader(tree, formatDue);
	// Raw HTML in a note stays text: micromark escapes it.
	const html = micromark(stringifyMarkdown(tree), {
		extensions: [gfmTable(), gfmStrikethrough(), gfmAutolinkLiteral()],
		htmlExtensions: [gfmTableHtml(), gfmStrikethroughHtml(), gfmAutolinkLiteralHtml()]
	});
	return (
		html
			// A task has its box instead of a bullet.
			.replace(/<li>(\s*(?:<p>)?)([☐☑])/g, '<li style="list-style-type:none">$1$2')
			// Without a border a pasted table has no lines.
			.replaceAll('<table>', '<table border="1" style="border-collapse:collapse">')
	);
}

export const shareHtml = (notes: readonly Note[], formatDue: (due: Date) => string) =>
	notes.map((note) => noteHtml(note, formatDue)).join('\n<hr />\n');
