import type { Attachment } from 'svelte/attachments';

const DELAY = 500;
/** How far a finger may wander and still be holding still. */
const TOLERANCE = 10;

/**
 * Calls `onpress` after the element has been held for a while. The click that ends the hold is
 * swallowed wherever it lands, so neither the link nor what appeared under the finger reacts.
 */
export const longPress =
	(onpress: () => void): Attachment<HTMLElement> =>
	(element) => {
		let timer: ReturnType<typeof setTimeout> | undefined;
		let start = { x: 0, y: 0 };
		let fired = false;

		const cancel = () => {
			clearTimeout(timer);
			timer = undefined;
		};
		const swallow = (event: Event) => {
			event.preventDefault();
			event.stopPropagation();
			release();
		};
		/** A hold need not end with a click; the next action of the user is left alone. */
		const release = () => {
			fired = false;
			removeEventListener('click', swallow, true);
			removeEventListener('pointerdown', release, true);
			removeEventListener('keydown', release, true);
			removeEventListener('popstate', release);
		};
		const fire = () => {
			cancel();
			fired = true;
			addEventListener('click', swallow, true);
			addEventListener('pointerdown', release, true);
			addEventListener('keydown', release, true);
			addEventListener('popstate', release);
			onpress();
		};
		/** While notes are being selected, a card is a checkbox and needs no holding. */
		const onCheckbox = (event: Event) => !!(event.target as Element).closest('[role="checkbox"]');

		const listeners = {
			pointerdown(event: PointerEvent) {
				fired = false;
				if (!event.isPrimary || event.button !== 0 || onCheckbox(event)) return;
				start = { x: event.clientX, y: event.clientY };
				timer = setTimeout(fire, DELAY);
			},
			pointermove(event: PointerEvent) {
				const distance = Math.hypot(event.clientX - start.x, event.clientY - start.y);
				if (timer !== undefined && distance > TOLERANCE) cancel();
			},
			pointerup: cancel,
			pointercancel: cancel,
			pointerleave: cancel,
			/**
			 * Touch screens report a long press as a request for the context menu. From the controls
			 * of a player nothing else comes: it keeps the rest to itself.
			 */
			contextmenu(event: PointerEvent) {
				const held = event.pointerType === 'touch' && !onCheckbox(event);
				if (!fired && (timer !== undefined || held)) fire();
				if (fired) event.preventDefault();
			}
		};

		for (const [type, listener] of Object.entries(listeners)) {
			element.addEventListener(type, listener as EventListener);
		}
		return () => {
			cancel();
			for (const [type, listener] of Object.entries(listeners)) {
				element.removeEventListener(type, listener as EventListener);
			}
		};
	};
