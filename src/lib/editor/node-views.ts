/** Node views that work only in the browser. */
import Bell from '@lucide/svelte/icons/bell';
import Star from '@lucide/svelte/icons/star';
import { Image } from '@tiptap/extension-image';
import { closeHistory } from '@tiptap/pm/history';
import { mount, unmount } from 'svelte';
import MediaItem from '../components/MediaItem.svelte';
import { formatDate } from '../domain/date-format.ts';
import { parseDateTime } from '../domain/reminder.ts';
import { attachmentId } from '../markdown/attachments.ts';
import { m } from '../paraglide/messages.js';
import { platform } from '../platform/registry.ts';
import type { MediaState } from '../platform/types.ts';
import { notices } from '../state/notices.svelte.ts';
import { dateStyle } from '../state/settings.svelte.ts';
import { MemoTaskItem, Recording } from './schema.ts';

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
				checkbox.setAttribute('aria-label', m['todo.done']());
				label.append(checkbox);

				const star = element('span', 'task-star');
				star.contentEditable = 'false';
				star.setAttribute('role', 'img');
				star.setAttribute('aria-label', m['toolbar.important_task']());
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

/** A player with the button that removes the recording, as above a TODO list. */
export const MemoRecording = Recording.extend({
	addNodeView() {
		return ({ node, getPos, editor }) => {
			const wrapper = element('span', 'memo-recording');
			wrapper.contentEditable = 'false';
			const list = element('ul');
			wrapper.append(list);

			const remove = () => {
				const position = getPos();
				if (position === undefined) return;
				const { state } = editor;
				const at = state.doc.resolve(position);
				// A line that holds nothing but the recording goes with it.
				const alone = at.depth === 1 && at.parent.childCount === 1 && state.doc.childCount > 1;
				const tr = alone
					? state.tr.delete(at.before(), at.after())
					: state.tr.delete(position, position + node.nodeSize);
				// A step of its own, also right after the recording was added.
				editor.view.dispatch(closeHistory(tr));
			};
			const player = mount(MediaItem, {
				target: list,
				props: { url: String(node.attrs.src), name: String(node.attrs.name), onremove: remove }
			});

			return {
				dom: wrapper,
				// Clicks belong to the player, not to the text around it.
				stopEvent: () => true,
				ignoreMutation: () => true,
				update: (updated) =>
					updated.type.name === this.name &&
					updated.attrs.src === node.attrs.src &&
					updated.attrs.name === node.attrs.name,
				destroy: () => void unmount(player)
			};
		};
	}
});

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
					button.textContent = m['media.restore_access_to']({ name: state.name });
					button.addEventListener('mousedown', (event) => event.preventDefault());
					button.addEventListener('click', () => {
						state.request().then(
							(next) => show(next, alt),
							(error: unknown) => notices.error(m['errors.restore_access'](), error)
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
						(error: unknown) => notices.error(m['errors.load_image'](), error)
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
