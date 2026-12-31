/** Reading Markdown and plain text files as notes: the reverse of the export. */
import type { PhrasingContent } from 'mdast';
import { isHexColor } from '../domain/color.ts';
import { isValidDateTime, NOTE_TYPES, type NoteType } from '../domain/note.ts';
import { attachmentId } from './attachments.ts';
import { parseMarkdown, stringifyMarkdown, walk } from './mdast.ts';
import { parseTodo, serializeTodo } from './todo.ts';

export interface ImportedMeta {
	labels: string[];
	color: { name: string; value: string | null } | null;
	important: boolean;
	remindAt: string | null;
	type: NoteType | null;
	id: string | null;
	createdAt: number | null;
	updatedAt: number | null;
	archived: boolean;
	/** Media types of linked files that their names do not tell. */
	types: Record<string, string>;
}

export interface ImportedDocument {
	meta: ImportedMeta;
	/** Empty when the file has no first level heading to take it from. */
	title: string;
	body: string;
}

const emptyMeta = (): ImportedMeta => ({
	labels: [],
	color: null,
	important: false,
	remindAt: null,
	type: null,
	id: null,
	createdAt: null,
	updatedAt: null,
	archived: false,
	types: {}
});

const FRONT_MATTER = /^---\n([\s\S]*?)\n---[ \t]*(?:\n|$)/;
const KEY_LINE = /^([A-Za-z_][\w-]*):(?:[ \t]+(.*))?$/;
/** Lines that may follow a key: list items, indented continuations, comments and blanks. */
const CONTINUATION = /^(?:[ \t]*-(?:[ \t].*)?|[ \t]+\S.*|#.*|[ \t]*)$/;

function unquote(value: string): string {
	const text = value.trim();
	if (text.startsWith('"')) {
		try {
			const parsed: unknown = JSON.parse(text);
			if (typeof parsed === 'string') return parsed;
		} catch {
			return text;
		}
	}
	return /^'.*'$/.test(text) ? text.slice(1, -1).replaceAll("''", "'") : text;
}

/** `[a, b]`, a block list or a single value. */
function parseList(value: string, rest: string[]): string[] | null {
	const items = rest.filter((line) => line.trim() && !line.startsWith('#'));
	if (!value) {
		if (!items.every((line) => /^[ \t]*-[ \t]/.test(line))) return null;
		return items.map((line) => unquote(line.replace(/^[ \t]*-[ \t]+/, '')));
	}
	if (items.length) return null;
	if (!value.startsWith('[')) return [unquote(value)];
	if (!value.endsWith(']')) return null;
	try {
		const parsed: unknown = JSON.parse(value);
		if (Array.isArray(parsed)) return parsed.map(String);
	} catch {
		// Not JSON; YAML allows the items without quotes.
	}
	return value.slice(1, -1).split(',').map(unquote);
}

/** Puts a recognized entry into `meta`; `false` when it is not understood. */
function readEntry(meta: ImportedMeta, key: string, value: string, rest: string[]): boolean {
	if (key === 'labels' || key === 'tags') {
		const list = parseList(value, rest);
		if (list) meta.labels.push(...list.filter(Boolean));
		return !!list;
	}
	if (rest.some((line) => line.trim())) return false;
	const text = unquote(value);
	switch (key) {
		case 'color':
			// A shade; files from earlier versions give a name here and the shade in `colorValue`.
			meta.color = { name: text, value: isHexColor(text) ? text : (meta.color?.value ?? null) };
			return !!text;
		case 'colorValue':
			if (!isHexColor(text)) return false;
			meta.color = { name: meta.color?.name ?? text, value: text };
			return true;
		case 'important':
		case 'archived':
			if (text !== 'true' && text !== 'false') return false;
			meta[key] = text === 'true';
			return true;
		case 'remind':
			if (!isValidDateTime(text)) return false;
			meta.remindAt = text;
			return true;
		case 'type':
			if (!(NOTE_TYPES as readonly string[]).includes(text)) return false;
			meta.type = text as NoteType;
			return true;
		case 'id':
			meta.id = text || null;
			return !!text;
		case 'created':
		case 'updated': {
			const time = Date.parse(text);
			if (Number.isNaN(time)) return false;
			meta[key === 'created' ? 'createdAt' : 'updatedAt'] = time;
			return true;
		}
		case 'media':
			try {
				const types = JSON.parse(value) as Record<string, unknown>;
				for (const [link, type] of Object.entries(types)) {
					if (typeof type === 'string') meta.types[link] = type;
				}
				return true;
			} catch {
				return false;
			}
		default:
			return false;
	}
}

/**
 * Splits off the front matter. What is not understood is returned as `unknown`, so that
 * nothing gets lost; a leading rule that only looks like front matter stays in the text.
 */
function readFrontMatter(markdown: string) {
	const meta = emptyMeta();
	const match = FRONT_MATTER.exec(markdown);
	const lines = match?.[1].split('\n') ?? [];
	if (
		!match ||
		!lines.some((line) => KEY_LINE.test(line)) ||
		!lines.every((line) => KEY_LINE.test(line) || CONTINUATION.test(line))
	) {
		return { meta, unknown: [] as string[], rest: markdown, titleKey: '' };
	}

	const entries: { key: string; value: string; rest: string[] }[] = [];
	const unknown: string[] = [];
	for (const line of lines) {
		const key = KEY_LINE.exec(line);
		if (key) entries.push({ key: key[1], value: (key[2] ?? '').trim(), rest: [] });
		else if (entries.length) entries.at(-1)!.rest.push(line);
		else if (line.trim()) unknown.push(line);
	}
	let titleKey = '';
	for (const { key, value, rest } of entries) {
		if (key === 'title' && !rest.length && value) titleKey = unquote(value);
		else if (!readEntry(meta, key, value, rest)) {
			unknown.push(value ? `${key}: ${value}` : `${key}:`, ...rest);
		}
	}
	return { meta, unknown, rest: markdown.slice(match[0].length), titleKey };
}

/** The text of the first level heading the content starts with, and the content without it. */
function takeTitle(markdown: string): { title: string; body: string } {
	const [first] = parseMarkdown(markdown).children;
	if (first?.type !== 'heading' || first.depth !== 1) return { title: '', body: markdown };
	let title = '';
	walk(first, (node) => {
		if (node.type === 'text' || node.type === 'inlineCode') title += node.value;
	});
	return { title: title.trim(), body: markdown.slice(first.position!.end.offset) };
}

export function parseDocument(text: string): ImportedDocument {
	const markdown = text.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
	const { meta, unknown, rest, titleKey } = readFrontMatter(markdown);
	const heading = takeTitle(rest.replace(/^\n+/, ''));
	let body = heading.body.replace(/^\n+/, '').trimEnd();
	if (unknown.length) {
		const front = stringifyMarkdown({
			type: 'root',
			children: [{ type: 'code', lang: 'yaml', value: unknown.join('\n') }]
		});
		body = [front, body].filter(Boolean).join('\n\n');
	}
	return { meta, title: heading.title || titleKey, body };
}

/** An address of a file next to the imported one, as opposed to a web or app address. */
const isRelative = (url: string) => !!url && !/^(?:[a-z][a-z0-9+.-]*:|\/\/|#)/i.test(url);

/** The relative addresses of pictures and links in the content. */
export function relativeLinks(markdown: string): string[] {
	const urls = new Set<string>();
	walk(parseMarkdown(markdown), (node) => {
		if (node.type === 'link' || node.type === 'image' || node.type === 'definition') {
			if (isRelative(node.url)) urls.add(node.url);
		}
	});
	return [...urls];
}

/** Replaces the addresses of pictures and links, leaving the rest of the content as it is. */
export function replaceLinks(markdown: string, links: ReadonlyMap<string, string>): string {
	const edits: { at: number; url: string }[] = [];
	walk(parseMarkdown(markdown), (node) => {
		if (node.type !== 'link' && node.type !== 'image' && node.type !== 'definition') return;
		if (!links.has(node.url) || !node.position) return;
		// The address comes after the text of the link, so the last occurrence is the one.
		const start = node.position.start.offset!;
		const at = markdown.lastIndexOf(node.url, node.position.end.offset! - node.url.length);
		if (at >= start) edits.push({ at, url: node.url });
	});
	return edits
		.sort((a, b) => b.at - a.at)
		.reduce(
			(text, { at, url }) => text.slice(0, at) + links.get(url)! + text.slice(at + url.length),
			markdown
		);
}

const isMediaLink = (node: PhrasingContent) =>
	node.type === 'image' ||
	(node.type === 'link' && (!!attachmentId(node.url) || isRelative(node.url))) ||
	node.type === 'break' ||
	(node.type === 'text' && !node.value.trim());

/** A heading with nothing but task lists and media under it is a TODO list already. */
export function looksLikeTodo(title: string, body: string): boolean {
	if (!title) return false;
	const blocks = parseMarkdown(body).children;
	return (
		blocks.some((block) => block.type === 'list') &&
		blocks.every((block) =>
			block.type === 'list'
				? block.children.every((item) => typeof item.checked === 'boolean')
				: block.type === 'paragraph' && block.children.every(isMediaLink)
		)
	);
}

/** Keeps the line breaks of plain text, which Markdown would join into one line. */
function keepLineBreaks(text: string): string {
	const ranges: [number, number][] = [];
	walk(parseMarkdown(text), (node) => {
		if (node.type === 'paragraph' && node.position) {
			ranges.push([node.position.start.offset!, node.position.end.offset!]);
		}
	});
	return ranges
		.reverse()
		.reduce(
			(result, [start, end]) =>
				result.slice(0, start) +
				result.slice(start, end).replace(/(?<!\\| {2})\n/g, '\\\n') +
				result.slice(end),
			text
		);
}

/** The content as the chosen kind of note keeps it. `plain` marks text that is not Markdown. */
export function importedBody(body: string, type: NoteType, plain: boolean): string {
	if (type === 'note') return plain ? keepLineBreaks(body) : body;
	// Every line of plain text is a task of its own.
	const source = plain
		? body
				.split('\n')
				.filter((line) => line.trim())
				.join('\n\n')
		: body;
	return serializeTodo(parseTodo(source));
}
