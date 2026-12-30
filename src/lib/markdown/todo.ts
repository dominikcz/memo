/**
 * A TODO note as a flat list of items with indentation, plus the media attached to it.
 * The Markdown stays the portable source: nested task lists after the media paragraphs.
 */
import type { Definition, ListItem, Nodes, PhrasingContent, Root, RootContent } from 'mdast';
import { hasLeadingStar, stripLeadingStars } from '../domain/note.ts';
import {
	extractDoneAt,
	extractReminder,
	formatDoneMarker,
	formatReminderMarker,
	stripMarkers
} from '../domain/reminder.ts';
import type { TodoItem } from '../domain/todo.ts';
import { attachmentId } from './attachments.ts';
import { parseMarkdown, stringifyMarkdown, walk } from './mdast.ts';

export interface TodoMedia {
	url: string;
	name: string;
	image: boolean;
}

export interface Todo {
	items: TodoItem[];
	media: TodoMedia[];
}

const stripTags = (html: string) => html.replace(/<!--[\s\S]*?-->|<[^>]*>/g, ' ');

/** Web and mail addresses, which must not be escaped or they stop being links. */
const ADDRESS = /((?:https?:\/\/|www\.)[^\s<>]+|[\w.+-]+@[\w-]+(?:\.[\w-]+)+)/;

/** Whether the label written on its own is read back as this very link. */
function isBareAddress(url: string, label: string) {
	const [block] = parseMarkdown(label).children;
	if (block?.type !== 'paragraph' || block.children.length !== 1) return false;
	const [link] = block.children;
	return link.type === 'link' && link.url === url;
}

/**
 * The inline content of an item without what is stored separately (pictures, attachments, the
 * star and the due date). Addresses written as such stay text.
 */
function itemContent(
	nodes: PhrasingContent[],
	definitions: Map<string, Definition>
): PhrasingContent[] {
	const clean = (node: PhrasingContent): PhrasingContent[] => {
		switch (node.type) {
			case 'image':
			case 'imageReference':
				return [];
			case 'text':
				return [{ type: 'text', value: stripMarkers(node.value) }];
			case 'link':
			case 'linkReference': {
				const target = node.type === 'link' ? node : definitions.get(node.identifier);
				if (!target) return node.children.flatMap(clean);
				if (attachmentId(target.url)) return [];
				const [only, ...rest] = node.children;
				const { url, title } = target;
				if (!title && !rest.length && only?.type === 'text' && isBareAddress(url, only.value)) {
					return [only];
				}
				return [{ type: 'link', url, title, children: node.children.flatMap(clean) }];
			}
			default:
				return 'children' in node ? [{ ...node, children: node.children.flatMap(clean) }] : [node];
		}
	};
	const content = nodes.flatMap(clean);

	// Spaces left where something was taken out would end up escaped in the Markdown.
	const first = content[0];
	if (first?.type === 'text') content[0] = { ...first, value: stripLeadingStars(first.value) };
	const head = content[0];
	if (head?.type === 'text') content[0] = { ...head, value: head.value.trimStart() };
	const tail = content.at(-1);
	if (tail?.type === 'text') content[content.length - 1] = { ...tail, value: tail.value.trimEnd() };
	return content.filter((node) => node.type !== 'text' || node.value);
}

function keepAddresses(nodes: PhrasingContent[]): PhrasingContent[] {
	return nodes.flatMap((node): PhrasingContent[] => {
		if (node.type === 'text') {
			return node.value
				.split(ADDRESS)
				.map((value, i) => ({ type: i % 2 ? ('html' as const) : ('text' as const), value }))
				.filter((part) => part.value);
		}
		// The text of a link is never turned into another link.
		if (node.type === 'link' || !('children' in node)) return [node];
		return [{ ...node, children: keepAddresses(node.children) }];
	});
}

/**
 * Reads any Markdown as a TODO list: every list item, paragraph, heading, table row and line
 * of code becomes an item with plain text. Images and attachment links become media.
 */
export function parseTodo(markdown: string): Todo {
	const tree = parseMarkdown(markdown);
	const definitions = new Map<string, Definition>();
	walk(tree, (node) => {
		if (node.type === 'definition') definitions.set(node.identifier, node);
	});
	const items: TodoItem[] = [];
	const media: TodoMedia[] = [];

	const plainText = (node: Nodes): string => {
		const children = () => ('children' in node ? node.children.map(plainText).join('') : '');
		switch (node.type) {
			case 'text':
			case 'inlineCode':
				return node.value;
			case 'break':
				return ' ';
			case 'html':
				return stripTags(node.value);
			case 'image':
			case 'imageReference': {
				const url = node.type === 'image' ? node.url : definitions.get(node.identifier)?.url;
				if (!url) return node.alt ?? '';
				media.push({ url, name: node.alt ?? '', image: true });
				return '';
			}
			case 'link':
			case 'linkReference': {
				const url = node.type === 'link' ? node.url : definitions.get(node.identifier)?.url;
				const text = children();
				if (url && attachmentId(url)) {
					media.push({ url, name: text, image: false });
					return '';
				}
				// Keep the address readable, unless the text already is the address.
				return !url || url === text || isBareAddress(url, text) ? text : `${text} (${url})`;
			}
			default:
				return children();
		}
	};

	/** `keepEmpty` preserves empty checkboxes; empty paragraphs are not worth an item. */
	const add = (
		raw: string,
		depth: number,
		{ checked = false, keepEmpty = false, inline = [] as PhrasingContent[] } = {}
	) => {
		let text = raw.replace(/\s+/g, ' ').trim();
		const important = hasLeadingStar(text);
		if (important) text = stripLeadingStars(text);
		const reminder = extractReminder(text);
		const done = extractDoneAt(reminder.text);
		text = done.text.replace(/\s+/g, ' ').trim();
		if (!text && !important && !reminder.remindAt && !keepEmpty) return;
		const item: TodoItem = {
			text,
			checked,
			important,
			remindAt: reminder.remindAt,
			doneAt: checked ? done.doneAt : null,
			depth
		};
		const content = itemContent(inline, definitions);
		if (content.some((node) => node.type !== 'text')) {
			const paragraph = { type: 'paragraph' as const, children: content };
			item.source = {
				text,
				markdown: stringifyMarkdown({ type: 'root', children: [paragraph] })
			};
		}
		items.push(item);
	};

	const readItem = (item: ListItem, depth: number) => {
		const [first, ...rest] = item.children;
		const paragraph = first?.type === 'paragraph' ? first : null;
		const before = media.length;
		const text = paragraph ? plainText(paragraph) : '';
		// An item holding nothing but a picture moves to the media instead of staying empty.
		add(text, depth, {
			checked: item.checked ?? false,
			keepEmpty: media.length === before,
			inline: paragraph?.children
		});
		const own = items.length;
		for (const child of paragraph ? rest : item.children) {
			if (child.type === 'list') {
				for (const nested of child.children) readItem(nested, own ? depth + 1 : depth);
			} else {
				readBlock(child, depth);
			}
		}
	};

	const readBlock = (node: RootContent, depth: number) => {
		switch (node.type) {
			case 'list':
				for (const item of node.children) readItem(item, depth);
				break;
			case 'blockquote':
				for (const child of node.children) readBlock(child, depth);
				break;
			case 'table':
				for (const row of node.children) {
					add(
						row.children
							.map((cell) => plainText(cell).trim())
							.filter(Boolean)
							.join(' · '),
						depth
					);
				}
				break;
			case 'code':
				for (const line of node.value.split('\n')) add(line, depth);
				break;
			case 'definition':
			case 'thematicBreak':
				break;
			case 'paragraph':
			case 'heading':
				add(plainText(node), depth, { inline: node.children });
				break;
			default:
				add(plainText(node), depth);
		}
	};

	for (const node of tree.children) readBlock(node, 0);
	return { items, media: [...new Map(media.map((m) => [m.url, m])).values()] };
}

export function serializeTodo({ items, media }: Todo): string {
	const root: Root = {
		type: 'root',
		children: media.map(({ url, name, image }) => ({
			type: 'paragraph',
			children: [
				image
					? { type: 'image', url, alt: name }
					: { type: 'link', url, children: [{ type: 'text', value: name }] }
			]
		}))
	};

	/** The last item on each depth; its nested list receives deeper items. */
	const parents: ListItem[] = [];
	const top: ListItem[] = [];
	const noDefinitions = new Map<string, Definition>();
	for (const item of items) {
		const text = item.text.trim();
		let content: PhrasingContent[] = text ? [{ type: 'text', value: text }] : [];
		if (item.source?.text === text) {
			const [paragraph] = parseMarkdown(item.source.markdown).children;
			if (paragraph?.type === 'paragraph') {
				content = itemContent(paragraph.children, noDefinitions);
			}
		}
		const children = keepAddresses(content);
		if (item.important) {
			children.unshift({ type: 'text', value: children.length ? '★ ' : '★' });
		}
		if (item.remindAt) {
			if (children.length) children.push({ type: 'text', value: ' ' });
			children.push({ type: 'html', value: formatReminderMarker(item.remindAt) });
		}
		if (item.checked && item.doneAt) {
			if (children.length) children.push({ type: 'text', value: ' ' });
			children.push({ type: 'html', value: formatDoneMarker(item.doneAt) });
		}
		const node: ListItem = {
			type: 'listItem',
			spread: false,
			checked: item.checked,
			children: [{ type: 'paragraph', children }]
		};

		const depth = Math.min(item.depth, parents.length);
		parents.length = depth;
		const parent = parents[depth - 1];
		if (!parent) top.push(node);
		else {
			const last = parent.children.at(-1);
			if (last?.type === 'list') last.children.push(node);
			else parent.children.push({ type: 'list', ordered: false, spread: false, children: [node] });
		}
		parents.push(node);
	}
	if (top.length) {
		root.children.push({ type: 'list', ordered: false, spread: false, children: top });
	}
	return stringifyMarkdown(root);
}
