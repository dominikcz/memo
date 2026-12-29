/** Reads note content for cards, the important view and due dates. */
import type { JSONContent } from '@tiptap/core';
import { hasLeadingStar, stripLeadingStars, type Note } from '../domain/note.ts';
import { extractReminder, REMINDER_PREFIX } from '../domain/reminder.ts';
import { markdownToDoc } from './convert.ts';

export interface Task {
	text: string;
	checked: boolean;
	important: boolean;
	remindAt: string | null;
	children: Task[];
}

export interface PreviewLine {
	kind: 'text' | 'heading' | 'bullet' | 'number' | 'task';
	text: string;
	checked?: boolean;
	important?: boolean;
	number?: number;
}

export interface PreviewImage {
	src: string;
	alt: string;
}

export type Preview = { image: PreviewImage | null } & (
	| { kind: 'lines'; lines: PreviewLine[] }
	| { kind: 'todo'; open: PreviewLine[]; done: PreviewLine[] }
);

export const PREVIEW_LIMIT = 5;

const stripTags = (html: string) => html.replace(/<!--[\s\S]*?-->|<[^>]*>/g, ' ');

function plainText(nodes: JSONContent[] = []): string {
	return nodes
		.map((node) => {
			if (node.type === 'text') return node.text ?? '';
			if (node.type === 'image') return (node.attrs?.alt as string | null) || 'Image';
			if (node.type === 'rawHtmlInline') return stripTags(String(node.attrs?.value ?? ''));
			if (node.type === 'hardBreak') return '\n';
			return plainText(node.content);
		})
		.join('');
}

const clean = (text: string) => extractReminder(text).text.replace(/\s+/g, ' ').trim();

/** Tasks from the lists closest to `nodes`; subtasks go to `children`. */
function tasksIn(nodes: JSONContent[] = []): Task[] {
	return nodes.flatMap((node): Task[] => {
		if (node.type !== 'taskItem') return tasksIn(node.content);
		const [paragraph, ...rest] = node.content ?? [];
		return [
			{
				text: clean(plainText(paragraph?.content)),
				checked: !!node.attrs?.checked,
				important: !!node.attrs?.important,
				remindAt: (node.attrs?.remindAt as string | null) ?? null,
				children: tasksIn(rest)
			}
		];
	});
}

export const extractTasks = (markdown: string) => tasksIn(markdownToDoc(markdown).content);

export function flattenTasks(tasks: Task[]): Task[] {
	return tasks.flatMap((task) => [task, ...flattenTasks(task.children)]);
}

const taskLine = (task: Task): PreviewLine => ({
	kind: 'task',
	text: task.text,
	checked: task.checked,
	important: task.important
});

function textLine(kind: PreviewLine['kind'], raw: string): PreviewLine[] {
	const important = hasLeadingStar(raw);
	const text = clean(important ? stripLeadingStars(raw) : raw);
	return text ? [{ kind, text, important }] : [];
}

function linesFrom(nodes: JSONContent[] = []): PreviewLine[] {
	return nodes.flatMap((node): PreviewLine[] => {
		switch (node.type) {
			case 'heading':
				return textLine('heading', plainText(node.content));
			case 'paragraph':
			case 'codeBlock':
				return plainText(node.content)
					.split('\n')
					.flatMap((part) => textLine('text', part));
			case 'taskList':
				return (node.content ?? []).flatMap((item) => tasksIn([item]).map(taskLine));
			case 'bulletList':
			case 'orderedList': {
				const ordered = node.type === 'orderedList';
				const start = Number(node.attrs?.start ?? 1);
				return (node.content ?? []).flatMap((item, index) =>
					textLine(ordered ? 'number' : 'bullet', plainText(item.content?.[0]?.content)).map(
						(line) => (ordered ? { ...line, number: start + index } : line)
					)
				);
			}
			case 'table':
				return (node.content ?? []).flatMap((row) =>
					textLine(
						'text',
						(row.content ?? [])
							.map((cell) => plainText(cell.content?.[0]?.content).trim())
							.filter(Boolean)
							.join(' · ')
					)
				);
			case 'rawHtml':
				return textLine('text', stripTags(String(node.attrs?.value ?? '')));
			case 'blockquote':
				return linesFrom(node.content);
			default:
				return [];
		}
	});
}

/** Removes the first image from the document so its description is not repeated in preview lines. */
function takeFirstImage(node: JSONContent): PreviewImage | null {
	const children = node.content ?? [];
	for (const [index, child] of children.entries()) {
		if (child.type === 'image') {
			children.splice(index, 1);
			return {
				src: String(child.attrs?.src ?? ''),
				alt: (child.attrs?.alt as string | null) || 'Image'
			};
		}
		const image = takeFirstImage(child);
		if (image) return image;
	}
	return null;
}

export function buildPreview(note: Pick<Note, 'type' | 'body'>, limit = PREVIEW_LIMIT): Preview {
	const doc = markdownToDoc(note.body);
	const image = takeFirstImage(doc);
	if (note.type === 'todo') {
		const tasks = tasksIn(doc.content);
		if (tasks.length) {
			const open = tasks.filter((t) => !t.checked).slice(0, limit);
			const done = tasks.filter((t) => t.checked).slice(0, limit - open.length);
			return { kind: 'todo', image, open: open.map(taskLine), done: done.map(taskLine) };
		}
	}
	return { kind: 'lines', image, lines: linesFrom(doc.content).slice(0, limit) };
}

/** The nearest due date of the note or of an unfinished task. */
export function nearestDeadline(note: Pick<Note, 'remindAt' | 'body'>): string | null {
	// Parsing is expensive and pointless when no task can have a due date.
	const tasks = note.body.includes(REMINDER_PREFIX) ? flattenTasks(extractTasks(note.body)) : [];
	const deadlines = tasks.filter((task) => !task.checked).map((task) => task.remindAt);
	return (
		[note.remindAt, ...deadlines].filter((value): value is string => value !== null).sort()[0] ??
		null
	);
}
