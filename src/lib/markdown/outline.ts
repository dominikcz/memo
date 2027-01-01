/** Reads note content for cards, the views of the list and due dates. */
import type { JSONContent } from '@tiptap/core';
import { hasLeadingStar, stripLeadingStars, type Note } from '../domain/note.ts';
import { extractDoneAt, REMINDER_PREFIX, stripMarkers } from '../domain/reminder.ts';
import { attachmentId } from './attachments.ts';
import { markdownToDoc } from './convert.ts';

export interface Task {
	text: string;
	checked: boolean;
	important: boolean;
	remindAt: string | null;
	doneAt: string | null;
	children: Task[];
}

export interface PreviewLine {
	kind: 'text' | 'heading' | 'bullet' | 'number' | 'task';
	text: string;
	checked?: boolean;
	important?: boolean;
	number?: number;
	/** Due date of an unfinished task. */
	remindAt?: string;
}

export type Preview =
	| { kind: 'lines'; lines: PreviewLine[] }
	| {
			kind: 'todo';
			open: PreviewLine[];
			/** How many tasks are done, subtasks too; they are never shown. */
			done: number;
			/** Unfinished tasks of a list, subtasks too, that are not shown. */
			more?: number;
	  };

export interface PreviewOptions {
	limit?: number;
	/** For the important view: nothing done, important tasks first. */
	focusImportant?: boolean;
}

export const PREVIEW_LIMIT = 5;

const stripTags = (html: string) => html.replace(/<!--[\s\S]*?-->|<[^>]*>/g, ' ');

function plainText(nodes: JSONContent[] = []): string {
	return nodes
		.map((node) => {
			if (node.type === 'text') return node.text ?? '';
			if (node.type === 'image') return (node.attrs?.alt as string | null) || '🖼';
			if (node.type === 'rawHtmlInline') return stripTags(String(node.attrs?.value ?? ''));
			if (node.type === 'hardBreak') return '\n';
			if (node.type === 'recording') return String(node.attrs?.name ?? '');
			return plainText(node.content);
		})
		.join('');
}

const clean = (text: string) => stripMarkers(text).replace(/\s+/g, ' ').trim();

/** Tasks from the lists closest to `nodes`; subtasks go to `children`. */
function tasksIn(nodes: JSONContent[] = []): Task[] {
	return nodes.flatMap((node): Task[] => {
		if (node.type !== 'taskItem') return tasksIn(node.content);
		const [paragraph, ...rest] = node.content ?? [];
		const text = plainText(paragraph?.content);
		return [
			{
				text: clean(text),
				checked: !!node.attrs?.checked,
				important: !!node.attrs?.important,
				remindAt: (node.attrs?.remindAt as string | null) ?? null,
				doneAt: extractDoneAt(text).doneAt,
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
	important: task.important,
	remindAt: task.checked ? undefined : (task.remindAt ?? undefined)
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

/** A link to an attached file other than a picture. */
const isRecording = (node: JSONContent) =>
	node.type === 'recording' ||
	!!node.marks?.some((mark) => mark.type === 'link' && attachmentId(String(mark.attrs?.href)));

/** What a card shows in its carousel is not repeated as text. */
function dropMedia(node: JSONContent) {
	if (!node.content) return;
	node.content = node.content.filter((child) => child.type !== 'image' && !isRecording(child));
	node.content.forEach(dropMedia);
}

function todoPreview(tasks: Task[], limit: number): Preview {
	return {
		kind: 'todo',
		open: tasks
			.filter((task) => !task.checked)
			.slice(0, limit)
			.map(taskLine),
		done: flattenTasks(tasks).filter((task) => task.checked).length
	};
}

/** The important view: unfinished tasks only, and the starred ones at any depth. */
function focusPreview(
	note: Pick<Note, 'type'> & { important?: boolean },
	doc: JSONContent,
	limit: number
): Preview {
	const tasks = tasksIn(doc.content);
	const starred = flattenTasks(tasks).filter((task) => task.important && !task.checked);
	const todo = (lines: Task[]): Preview => ({
		kind: 'todo',
		open: lines.slice(0, limit).map(taskLine),
		done: 0
	});
	// A note starred as a whole also keeps the rest of its content.
	if (!note.important) return todo(starred);
	if (note.type === 'todo' && tasks.length) {
		return todo([...starred, ...tasks.filter((task) => !task.checked && !task.important)]);
	}
	const lines = linesFrom(doc.content).filter((line) => !line.checked);
	return { kind: 'lines', lines: lines.slice(0, limit) };
}

/** So that a card with the first few tasks of a list does not look like the whole of it. */
function withMore(preview: Preview, doc: JSONContent): Preview {
	if (preview.kind !== 'todo') return preview;
	const unfinished = flattenTasks(tasksIn(doc.content)).filter((task) => !task.checked);
	const more = unfinished.length - preview.open.length;
	return more > 0 ? { ...preview, more } : preview;
}

export function buildPreview(
	note: Pick<Note, 'type' | 'body'> & { important?: boolean },
	options: PreviewOptions = {}
): Preview {
	const { limit = PREVIEW_LIMIT } = options;
	const doc = markdownToDoc(note.body);
	dropMedia(doc);
	if (options.focusImportant) {
		const preview = focusPreview(note, doc, limit);
		return note.type === 'todo' ? withMore(preview, doc) : preview;
	}
	if (note.type === 'todo') {
		const tasks = tasksIn(doc.content);
		if (tasks.length) return withMore(todoPreview(tasks, limit), doc);
	}
	return { kind: 'lines', lines: linesFrom(doc.content).slice(0, limit) };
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
