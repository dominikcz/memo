import { parseMarkdown, walk } from './mdast.ts';

const PREFIX = 'memo://attachments/';

export const attachmentUrl = (id: string) => PREFIX + id;

export const attachmentId = (url: string) =>
	url.startsWith(PREFIX) ? url.slice(PREFIX.length) : null;

export interface AttachmentRef {
	id: string;
	name: string;
	image: boolean;
}

/** Attachments referenced in the content (images and links). */
export function attachmentRefs(markdown: string): AttachmentRef[] {
	if (!markdown.includes(PREFIX)) return [];
	const refs = new Map<string, AttachmentRef>();
	walk(parseMarkdown(markdown), (node) => {
		if (node.type !== 'link' && node.type !== 'image' && node.type !== 'definition') return;
		const id = attachmentId(node.url);
		if (!id || refs.has(id)) return;
		let name = node.type === 'image' ? (node.alt ?? '') : '';
		if (node.type === 'link') {
			walk(node, (child) => {
				if (child.type === 'text') name += child.value;
			});
		}
		refs.set(id, { id, name, image: node.type === 'image' });
	});
	return [...refs.values()];
}
