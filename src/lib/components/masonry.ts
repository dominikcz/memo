import type { Attachment } from 'svelte/attachments';

/** Grid row height and card spacing; must match `.cards.grid` in `app.css`. */
const ROW = 4;
const GAP = 12;

/** Makes a grid item span as many rows as its content is tall. */
export const masonryItem: Attachment<HTMLElement> = (element) => {
	const observer = new ResizeObserver(() => {
		element.style.gridRowEnd = `span ${Math.ceil((element.offsetHeight + GAP) / ROW)}`;
	});
	observer.observe(element);
	return () => {
		observer.disconnect();
		element.style.gridRowEnd = '';
	};
};
