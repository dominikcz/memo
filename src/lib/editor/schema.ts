/** Editor schema without node views, so it can also be used outside the browser. */
import { mergeAttributes, Node, type Extensions } from '@tiptap/core';
import { Code } from '@tiptap/extension-code';
import { Image } from '@tiptap/extension-image';
import { TaskItem, TaskList } from '@tiptap/extension-list';
import { TableCell, TableHeader, TableKit } from '@tiptap/extension-table';
import { StarterKit } from '@tiptap/starter-kit';

export const MemoTaskList = TaskList.extend({
	addAttributes() {
		return { ordered: { default: false, rendered: false } };
	}
});

export const MemoTaskItem = TaskItem.extend({
	addAttributes() {
		return {
			checked: {
				default: false,
				keepOnSplit: false,
				parseHTML: (element) => element.getAttribute('data-checked') === 'true',
				renderHTML: (attributes) => ({ 'data-checked': String(attributes.checked) })
			},
			important: {
				default: false,
				keepOnSplit: false,
				parseHTML: (element) => element.getAttribute('data-important') === 'true',
				renderHTML: (attributes) => (attributes.important ? { 'data-important': 'true' } : {})
			},
			remindAt: {
				default: null,
				keepOnSplit: false,
				parseHTML: (element) => element.getAttribute('data-remind-at'),
				renderHTML: (attributes) =>
					attributes.remindAt ? { 'data-remind-at': String(attributes.remindAt) } : {}
			}
		};
	}
});

/** A link to an attached recording; the editor shows it as a player. */
export const Recording = Node.create({
	name: 'recording',
	group: 'inline',
	inline: true,
	atom: true,
	addAttributes() {
		return {
			src: {
				default: '',
				rendered: false,
				parseHTML: (element) => element.getAttribute('href')
			},
			name: {
				default: '',
				rendered: false,
				parseHTML: (element) => element.textContent
			},
			title: { default: null, rendered: false }
		};
	},
	// Before the link mark, which would take any `a[href]`.
	parseHTML: () => [{ tag: 'a[data-recording]', priority: 60 }],
	renderHTML: ({ node }) => [
		'a',
		{ 'data-recording': '', href: String(node.attrs.src) },
		String(node.attrs.name)
	]
});

/** Raw HTML from Markdown is shown as text; it is never interpreted. */
const rawHtmlNode = (name: 'rawHtml' | 'rawHtmlInline', tag: 'div' | 'span') =>
	Node.create({
		name,
		group: tag === 'div' ? 'block' : 'inline',
		inline: tag === 'span',
		atom: true,
		addAttributes() {
			return {
				value: {
					default: '',
					rendered: false,
					parseHTML: (element) => element.textContent ?? ''
				}
			};
		},
		parseHTML: () => [{ tag: `${tag}[data-raw-html]` }],
		renderHTML: ({ node, HTMLAttributes }) => [
			tag,
			mergeAttributes(HTMLAttributes, { 'data-raw-html': '' }),
			String(node.attrs.value)
		]
	});

/** GFM allows only single-line content in a cell. */
const singleParagraphCells = [
	TableCell.extend({ content: 'paragraph' }),
	TableHeader.extend({ content: 'paragraph' })
];

export function memoExtensions({
	taskItem = MemoTaskItem,
	image = Image,
	recording = Recording
}: {
	taskItem?: typeof MemoTaskItem;
	image?: typeof Image;
	recording?: typeof Recording;
} = {}): Extensions {
	return [
		StarterKit.configure({
			code: false,
			underline: false,
			link: {
				openOnClick: false,
				isAllowedUri: (url, { defaultValidate }) =>
					url.startsWith('memo://attachments/') || defaultValidate(url)
			}
		}),
		// By default `code` excludes other marks, so `**`x`**` would lose its bold.
		Code.extend({ excludes: '' }),
		MemoTaskList,
		taskItem.configure({ nested: true }),
		TableKit.configure({ tableCell: false, tableHeader: false, table: { resizable: false } }),
		...singleParagraphCells,
		image.configure({ inline: true }),
		recording,
		rawHtmlNode('rawHtml', 'div'),
		rawHtmlNode('rawHtmlInline', 'span')
	];
}
