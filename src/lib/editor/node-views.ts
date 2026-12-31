/** Node views that work only in the browser. */
import Bell from '@lucide/svelte/icons/bell';
import Star from '@lucide/svelte/icons/star';
import { Image } from '@tiptap/extension-image';
import { mount, unmount } from 'svelte';
import { formatDate } from '../domain/date-format.ts';
import { parseDateTime } from '../domain/reminder.ts';
import { attachmentId } from '../markdown/attachments.ts';
import { platform } from '../platform/registry.ts';
import type { MediaState } from '../platform/types.ts';
import { notices } from '../state/notices.svelte.ts';
import { dateStyle } from '../state/settings.svelte.ts';
import { MemoTaskItem } from './schema.ts';

function element<K extends keyof HTMLElementTagNameMap>(tag: K, className = '') {
	const node = document.createElement(tag);
	node.className = className;
	return node;
}

export function createTaskItem(onReminder: (position: number) => void) {
	return MemoTaskItem.extend({
		addNodeView() {
			return ({ node, getPos, editor }) => {
				const item = element('li');
				item.dataset.type = 'taskItem';

				const label = element('label', 'task-check');
				label.contentEditable = 'false';
				const checkbox = element('input');
				checkbox.type = 'checkbox';
				checkbox.setAttribute('aria-label', 'Done');
				label.append(checkbox);

				const star = element('span', 'task-star');
				star.contentEditable = 'false';
				star.setAttribute('role', 'img');
				star.setAttribute('aria-label', 'Important task');
				const starIcon = mount(Star, { target: star, props: { size: '1em' } });

				const content = element('div', 'task-content');

				const reminder = element('button', 'task-reminder');
				reminder.type = 'button';
				reminder.contentEditable = 'false';
				const bellIcon = mount(Bell, { target: reminder, props: { size: '1em' } });
				const reminderText = element('span');
				reminder.append(reminderText);

				const render = (attrs: Record<string, unknown>) => {
					const remindAt = attrs.remindAt as string | null;
					item.dataset.checked = String(attrs.checked);
					item.dataset.important = String(attrs.important);
					item.toggleAttribute('data-remind-at', !!remindAt);
					checkbox.checked = !!attrs.checked;
					star.hidden = !attrs.important;
					reminder.hidden = !remindAt;
					reminderText.textContent = remindAt
						? formatDate(parseDateTime(remindAt), dateStyle(), { withTime: true })
						: '';
				};
				render(node.attrs);

				checkbox.addEventListener('mousedown', (event) => event.preventDefault());
				checkbox.addEventListener('change', () => {
					const position = getPos();
					if (position === undefined) return;
					editor.view.dispatch(
						editor.state.tr.setNodeAttribute(position, 'checked', checkbox.checked)
					);
				});
				reminder.addEventListener('mousedown', (event) => event.preventDefault());
				reminder.addEventListener('click', () => {
					const position = getPos();
					if (position !== undefined) onReminder(position);
				});

				item.append(label, star, content, reminder);

				return {
					dom: item,
					contentDOM: content,
					update: (updated) => {
						if (updated.type.name !== this.name) return false;
						render(updated.attrs);
						return true;
					},
					ignoreMutation: (mutation) =>
						mutation.type !== 'selection' && !content.contains(mutation.target),
					destroy: () => {
						void unmount(starIcon);
						void unmount(bellIcon);
					}
				};
			};
		}
	});
}

/** The `memo://` address stays in the document; `blob:` exists only in the DOM. */
export const MemoImage = Image.extend({
	addNodeView() {
		return ({ node }) => {
			const wrapper = element('span', 'memo-image');
			let source: string | null = null;

			const show = (state: MediaState, alt: string) => {
				if (state.status === 'ready') {
					const image = element('img');
					image.src = state.url;
					image.alt = alt;
					wrapper.replaceChildren(image);
				} else if (state.status === 'permission') {
					const button = element('button', 'memo-image-access');
					button.type = 'button';
					button.textContent = `Restore access to file “${state.name}”`;
					button.addEventListener('mousedown', (event) => event.preventDefault());
					button.addEventListener('click', () => {
						state.request().then(
							(next) => show(next, alt),
							(error: unknown) => notices.error('Failed to restore access', error)
						);
					});
					wrapper.replaceChildren(button);
				} else {
					const message = element('span', 'memo-image-error');
					message.setAttribute('role', 'alert');
					message.textContent = state.message;
					wrapper.replaceChildren(message);
				}
			};

			const render = (attrs: Record<string, unknown>) => {
				const src = typeof attrs.src === 'string' ? attrs.src : '';
				const alt = typeof attrs.alt === 'string' ? attrs.alt : '';
				if (src === source) return;
				source = src;
				const id = attachmentId(src);
				if (!id) {
					show({ status: 'ready', url: src, mimeType: '', name: alt }, alt);
					return;
				}
				platform()
					.media.resolve(id)
					.then(
						(state) => show(state, alt),
						(error: unknown) => notices.error('Failed to load the image', error)
					);
			};
			render(node.attrs);

			return {
				dom: wrapper,
				update: (updated) => {
					if (updated.type.name !== this.name) return false;
					render(updated.attrs);
					return true;
				},
				ignoreMutation: () => true
			};
		};
	}
});
