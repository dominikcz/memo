/**
 * Two-way conversion between Markdown (mdast) and a Tiptap document (JSON).
 * HTML from Markdown never reaches the DOM: it becomes a `rawHtml` node holding text.
 */
import type { JSONContent } from '@tiptap/core';
import type {
	AlignType,
	BlockContent,
	Definition,
	DefinitionContent,
	List,
	ListItem,
	PhrasingContent,
	Root,
	RootContent,
	TableCell
} from 'mdast';
import { hasLeadingStar, stripLeadingStars } from '../domain/note.ts';
import { extractReminder, formatReminderMarker } from '../domain/reminder.ts';
import { attachmentId } from './attachments.ts';
import { parseMarkdown, stringifyMarkdown, walk } from './mdast.ts';

type Mark = NonNullable<JSONContent['marks']>[number];
type Definitions = Map<string, Definition>;

// ---------- Markdown → document ----------

export function markdownToDoc(markdown: string): JSONContent {
	const tree = parseMarkdown(markdown);
	const definitions: Definitions = new Map();
	walk(tree, (node) => {
		if (node.type === 'definition') definitions.set(node.identifier, node);
	});
	const content = blocks(tree.children, definitions);
	return { type: 'doc', content: content.length ? content : [{ type: 'paragraph' }] };
}

function blocks(nodes: RootContent[], defs: Definitions): JSONContent[] {
	return nodes.flatMap((node): JSONContent[] => {
		switch (node.type) {
			case 'paragraph':
				return [{ type: 'paragraph', content: inline(node.children, defs) }];
			case 'heading':
				return [
					{
						type: 'heading',
						attrs: { level: node.depth },
						content: inline(node.children, defs)
					}
				];
			case 'blockquote': {
				const content = blocks(node.children, defs);
				return [
					{ type: 'blockquote', content: content.length ? content : [{ type: 'paragraph' }] }
				];
			}
			case 'list':
				return list(node, defs);
			case 'code':
				return [
					{
						type: 'codeBlock',
						attrs: { language: node.lang ?? null },
						content: node.value ? [{ type: 'text', text: node.value }] : []
					}
				];
			case 'thematicBreak':
				return [{ type: 'horizontalRule' }];
			case 'table': {
				const width = node.children[0]?.children.length ?? 0;
				return [
					{
						type: 'table',
						content: node.children.map((row, rowIndex) => ({
							type: 'tableRow',
							content: Array.from({ length: width }, (_, column) => ({
								type: rowIndex === 0 ? 'tableHeader' : 'tableCell',
								attrs: { align: node.align?.[column] ?? null },
								content: [
									{
										type: 'paragraph',
										content: inline(row.children[column]?.children ?? [], defs)
									}
								]
							}))
						}))
					}
				];
			}
			case 'html':
				return [{ type: 'rawHtml', attrs: { value: node.value } }];
			case 'definition':
				return [];
			default:
				return 'value' in node
					? [{ type: 'paragraph', content: [{ type: 'text', text: String(node.value) }] }]
					: [];
		}
	});
}

function list(node: List, defs: Definitions): JSONContent[] {
	const groups: { task: boolean; start: number; items: ListItem[] }[] = [];
	node.children.forEach((item, index) => {
		const task = typeof item.checked === 'boolean';
		const current = groups.at(-1);
		if (current && current.task === task) current.items.push(item);
		else groups.push({ task, start: (node.start ?? 1) + index, items: [item] });
	});

	return groups.map((group) => {
		if (group.task) {
			return {
				type: 'taskList',
				attrs: { ordered: !!node.ordered },
				content: group.items.map((item) => taskItem(item, defs))
			};
		}
		const content = group.items.map((item) => ({
			type: 'listItem',
			content: itemContent(item, defs)
		}));
		return node.ordered
			? { type: 'orderedList', attrs: { start: group.start }, content }
			: { type: 'bulletList', content };
	});
}

function itemContent(item: ListItem, defs: Definitions): JSONContent[] {
	const content = blocks(item.children, defs);
	if (content[0]?.type !== 'paragraph') content.unshift({ type: 'paragraph' });
	return content;
}

function taskItem(item: ListItem, defs: Definitions): JSONContent {
	const [paragraph, ...rest] = itemContent(item, defs);
	let nodes = paragraph.content ?? [];
	let important = false;
	let remindAt: string | null = null;

	const [first] = nodes;
	if (first?.type === 'text' && hasLeadingStar(first.text ?? '')) {
		important = true;
		nodes = [{ ...first, text: stripLeadingStars(first.text ?? '') }, ...nodes.slice(1)];
	}

	nodes = nodes.map((node) => {
		if (node.type !== 'text') return node;
		const result = extractReminder(node.text ?? '');
		remindAt ??= result.remindAt;
		return { ...node, text: result.text };
	});

	if (remindAt) {
		const last = nodes.at(-1);
		if (last?.type === 'text') nodes[nodes.length - 1] = { ...last, text: last.text?.trimEnd() };
	}
	nodes = nodes.filter((node) => node.type !== 'text' || node.text);

	return {
		type: 'taskItem',
		attrs: { checked: !!item.checked, important, remindAt },
		content: [{ ...paragraph, content: nodes }, ...rest]
	};
}

function inline(nodes: PhrasingContent[], defs: Definitions, marks: Mark[] = []): JSONContent[] {
	const text = (value: string, extra: Mark[] = []): JSONContent[] => {
		if (!value) return [];
		const all = [...marks, ...extra];
		return [all.length ? { type: 'text', text: value, marks: all } : { type: 'text', text: value }];
	};
	const atom = (node: JSONContent): JSONContent[] => [marks.length ? { ...node, marks } : node];
	const nested = (children: PhrasingContent[], mark: Mark) =>
		inline(children, defs, [...marks, mark]);
	const link = (url: string, title: string | null | undefined): Mark => ({
		type: 'link',
		attrs: { href: url, title: title ?? null }
	});
	const image = (src: string, alt: string | null | undefined, title?: string | null) =>
		atom({ type: 'image', attrs: { src, alt: alt ?? null, title: title ?? null } });
	/** `null` for other links, also for one whose text has formatting of its own. */
	const recording = (
		url: string,
		title: string | null | undefined,
		children: PhrasingContent[]
	) => {
		const [only, ...rest] = children;
		if (attachmentId(url) === null || only?.type !== 'text' || rest.length) return null;
		const name = only.value.replace(/\r?\n/g, ' ');
		return atom({ type: 'recording', attrs: { src: url, name, title: title ?? null } });
	};

	return nodes.flatMap((node): JSONContent[] => {
		switch (node.type) {
			case 'text':
				return text(node.value.replace(/\r?\n/g, ' '));
			case 'strong':
				return nested(node.children, { type: 'bold' });
			case 'emphasis':
				return nested(node.children, { type: 'italic' });
			case 'delete':
				return nested(node.children, { type: 'strike' });
			case 'inlineCode':
				return text(node.value, [{ type: 'code' }]);
			case 'link':
				return (
					recording(node.url, node.title, node.children) ??
					nested(node.children, link(node.url, node.title))
				);
			case 'linkReference': {
				const def = defs.get(node.identifier);
				if (!def) return inline(node.children, defs, marks);
				return (
					recording(def.url, def.title, node.children) ??
					nested(node.children, link(def.url, def.title))
				);
			}
			case 'image':
				return image(node.url, node.alt, node.title);
			case 'imageReference': {
				const def = defs.get(node.identifier);
				return def ? image(def.url, node.alt, def.title) : text(node.alt ?? '');
			}
			case 'break':
				return atom({ type: 'hardBreak' });
			case 'html':
				return atom({ type: 'rawHtmlInline', attrs: { value: node.value } });
			default:
				return 'value' in node ? text(String(node.value)) : [];
		}
	});
}

// ---------- document → Markdown ----------

export function docToMarkdown(doc: JSONContent): string {
	const root: Root = { type: 'root', children: toBlocks(doc.content ?? [], false) };
	return stringifyMarkdown(root);
}

const attr = <T>(node: JSONContent, name: string): T | undefined =>
	node.attrs?.[name] as T | undefined;

function toBlocks(nodes: JSONContent[], inListItem: boolean): (BlockContent | DefinitionContent)[] {
	const result: (BlockContent | DefinitionContent)[] = [];
	nodes.forEach((node, index) => {
		const block = toBlock(node, inListItem && index === 0);
		if (!block) return;
		const previous = result.at(-1);
		// Adjacent task and bullet lists form a single mixed list in Markdown.
		if (block.type === 'list' && previous?.type === 'list' && previous.ordered === block.ordered) {
			previous.children.push(...block.children);
		} else {
			result.push(block);
		}
	});
	return result;
}

function toBlock(node: JSONContent, keepEmpty: boolean): BlockContent | null {
	const content = node.content ?? [];
	switch (node.type) {
		case 'paragraph': {
			const children = toInline(content);
			return children.length || keepEmpty ? { type: 'paragraph', children } : null;
		}
		case 'heading':
			return {
				type: 'heading',
				depth: (attr<number>(node, 'level') ?? 1) as 1 | 2 | 3 | 4 | 5 | 6,
				children: toInline(content)
			};
		case 'blockquote':
			return { type: 'blockquote', children: toBlocks(content, false) };
		case 'bulletList':
		case 'orderedList':
			return {
				type: 'list',
				ordered: node.type === 'orderedList',
				start: node.type === 'orderedList' ? (attr<number>(node, 'start') ?? 1) : null,
				spread: false,
				children: content.map((item) => ({
					type: 'listItem',
					spread: false,
					checked: null,
					children: toBlocks(item.content ?? [], true)
				}))
			};
		case 'taskList': {
			const ordered = attr<boolean>(node, 'ordered') ?? false;
			return {
				type: 'list',
				ordered,
				start: ordered ? 1 : null,
				spread: false,
				children: content.map(toTaskListItem)
			};
		}
		case 'codeBlock':
			return {
				type: 'code',
				lang: attr<string>(node, 'language') ?? null,
				value: content.map((c) => c.text ?? '').join('')
			};
		case 'horizontalRule':
			return { type: 'thematicBreak' };
		case 'table': {
			const rows = content.map((row) => row.content ?? []);
			return {
				type: 'table',
				align: (rows[0] ?? []).map((cell) => attr<AlignType>(cell, 'align') ?? null),
				children: rows.map((cells) => ({
					type: 'tableRow',
					children: cells.map(toTableCell)
				}))
			};
		}
		case 'rawHtml':
			return { type: 'html', value: attr<string>(node, 'value') ?? '' };
		default:
			return content.length ? { type: 'paragraph', children: toInline(content) } : null;
	}
}

function toTableCell(cell: JSONContent): TableCell {
	const inlineNodes = (cell.content ?? []).flatMap((p) => p.content ?? []);
	return {
		type: 'tableCell',
		children: toInline(
			inlineNodes.map((n) => (n.type === 'hardBreak' ? { type: 'text', text: ' ' } : n))
		)
	};
}

function toTaskListItem(item: JSONContent): ListItem {
	const [paragraph = { type: 'paragraph' }, ...rest] = item.content ?? [];
	let nodes = paragraph.content ?? [];
	const remindAt = attr<string | null>(item, 'remindAt') ?? null;
	let important = attr<boolean>(item, 'important') ?? false;

	const [first] = nodes;
	if (first?.type === 'text' && hasLeadingStar(first.text ?? '')) {
		important = true;
		nodes = [{ ...first, text: stripLeadingStars(first.text ?? '') }, ...nodes.slice(1)];
	}

	const children = toInline(nodes);
	if (important) {
		children.unshift({ type: 'text', value: children.length ? '★ ' : '★' });
	}
	if (remindAt) {
		if (children.length) children.push({ type: 'text', value: ' ' });
		children.push({ type: 'html', value: formatReminderMarker(remindAt) });
	}

	return {
		type: 'listItem',
		spread: false,
		checked: attr<boolean>(item, 'checked') ?? false,
		children: [{ type: 'paragraph', children }, ...toBlocks(rest, false)]
	};
}

const WRAPPERS = ['link', 'bold', 'italic', 'strike'] as const;

const findMark = (node: JSONContent, type: string) => node.marks?.find((m) => m.type === type);

const sameMark = (a: Mark | undefined, b: Mark) =>
	!!a && a.type === b.type && JSON.stringify(a.attrs ?? {}) === JSON.stringify(b.attrs ?? {});

function toInline(nodes: JSONContent[]): PhrasingContent[] {
	const trimmed = nodes.filter((node) => node.type !== 'text' || node.text);
	// A hard break at the end of a paragraph would be saved as a literal `\`.
	while (trimmed.at(-1)?.type === 'hardBreak') trimmed.pop();
	return group(trimmed, new Set());
}

/** Groups adjacent nodes sharing a mark, starting with the longest range. */
function group(nodes: JSONContent[], used: Set<string>): PhrasingContent[] {
	const result: PhrasingContent[] = [];
	let i = 0;
	while (i < nodes.length) {
		let best: { mark: Mark; end: number } | null = null;
		for (const type of WRAPPERS) {
			const mark = used.has(type) ? undefined : findMark(nodes[i], type);
			if (!mark) continue;
			let end = i + 1;
			while (end < nodes.length && sameMark(findMark(nodes[end], type), mark)) end++;
			if (!best || end > best.end) best = { mark, end };
		}
		if (!best) {
			result.push(...leaf(nodes[i]));
			i++;
			continue;
		}
		const children = group(nodes.slice(i, best.end), new Set([...used, best.mark.type]));
		result.push(...wrap(best.mark, children));
		i = best.end;
	}
	return result;
}

function wrap(mark: Mark, children: PhrasingContent[]): PhrasingContent[] {
	if (mark.type === 'link') {
		return [
			{
				type: 'link',
				url: String(mark.attrs?.href ?? ''),
				title: (mark.attrs?.title as string | null | undefined) ?? null,
				children
			}
		];
	}
	// Spaces at the edges of emphasis would break Markdown, so we move them outside.
	let before = '';
	let after = '';
	const inner = [...children];
	const head = inner[0];
	if (head?.type === 'text') {
		before = /^\s*/.exec(head.value)![0];
		inner[0] = { ...head, value: head.value.slice(before.length) };
	}
	const tail = inner.at(-1);
	if (tail?.type === 'text') {
		after = /\s*$/.exec(tail.value)![0];
		inner[inner.length - 1] = {
			...tail,
			value: tail.value.slice(0, tail.value.length - after.length)
		};
	}
	const content = inner.filter((c) => c.type !== 'text' || c.value);
	const type = mark.type === 'bold' ? 'strong' : mark.type === 'italic' ? 'emphasis' : 'delete';
	const result: PhrasingContent[] = [];
	if (before) result.push({ type: 'text', value: before });
	if (content.length) result.push({ type, children: content });
	if (after) result.push({ type: 'text', value: after });
	return result;
}

function leaf(node: JSONContent): PhrasingContent[] {
	switch (node.type) {
		case 'text':
			return findMark(node, 'code')
				? [{ type: 'inlineCode', value: node.text ?? '' }]
				: [{ type: 'text', value: node.text ?? '' }];
		case 'image':
			return [
				{
					type: 'image',
					url: attr<string>(node, 'src') ?? '',
					alt: attr<string>(node, 'alt') ?? '',
					title: attr<string>(node, 'title') ?? null
				}
			];
		case 'recording':
			return [
				{
					type: 'link',
					url: attr<string>(node, 'src') ?? '',
					title: attr<string>(node, 'title') ?? null,
					children: [{ type: 'text', value: attr<string>(node, 'name') ?? '' }]
				}
			];
		case 'hardBreak':
			return [{ type: 'break' }];
		case 'rawHtmlInline':
			return [{ type: 'html', value: attr<string>(node, 'value') ?? '' }];
		default:
			return toInline(node.content ?? []);
	}
}
