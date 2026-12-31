<!-- One attachment at a time: swipe, or use the arrows and dots laid over the media. -->
<script lang="ts">
	import ChevronLeft from '@lucide/svelte/icons/chevron-left';
	import ChevronRight from '@lucide/svelte/icons/chevron-right';
	import type { Attachment } from 'svelte/attachments';
	import type { TodoMedia } from '../markdown/todo.ts';
	import { m } from '../paraglide/messages.js';
	import MediaItem from './MediaItem.svelte';

	interface Props {
		media: TodoMedia[];
		/** Where a click on a picture leads. */
		href: string;
		/** CSS width of a slide; below 100% the edge of the next one stays visible. */
		slideWidth?: string;
		height?: string;
	}

	let { media, href, slideWidth = '100%', height = '9rem' }: Props = $props();

	let track: HTMLUListElement | undefined;
	let observer: IntersectionObserver | undefined;
	let current = $state(0);

	const slides = () => [...(track?.children ?? [])] as HTMLElement[];
	const watch = () => slides().forEach((slide) => observer?.observe(slide));

	/** The slide that is mostly in view is the current one. */
	const follow: Attachment<HTMLUListElement> = (element) => {
		track = element;
		observer = new IntersectionObserver(
			(entries) => {
				const visible = entries.find((entry) => entry.intersectionRatio >= 0.7);
				if (visible) current = slides().indexOf(visible.target as HTMLElement);
			},
			{ root: element, threshold: 0.7 }
		);
		watch();
		return () => observer?.disconnect();
	};

	function show(index: number) {
		const slide = slides()[index];
		if (!track || !slide || index === current) return;
		current = index;
		// Slides passing by during the animation must not change the current one.
		if ('onscrollend' in window) {
			observer?.disconnect();
			track.addEventListener('scrollend', watch, { once: true });
		}
		// Unlike `scrollIntoView`, this never scrolls the page itself.
		track.scrollTo({ left: slide.offsetLeft, behavior: 'smooth' });
	}
</script>

<div
	class={['carousel', { navigable: media.length > 1 }]}
	style:--slide-width={slideWidth}
	style:--media-height={height}
>
	<ul aria-label={m['media.label']()} {@attach follow}>
		{#each media as item (item.url)}
			<MediaItem url={item.url} name={item.name} {href} />
		{/each}
	</ul>
	{#if media.length > 1}
		<button
			type="button"
			class="arrow previous"
			aria-label={m['media.previous']()}
			disabled={current === 0}
			onclick={() => show(current - 1)}
		>
			<ChevronLeft size={18} />
		</button>
		<button
			type="button"
			class="arrow next"
			aria-label={m['media.next']()}
			disabled={current === media.length - 1}
			onclick={() => show(current + 1)}
		>
			<ChevronRight size={18} />
		</button>
		<div class="dots">
			{#each media as item, index (item.url)}
				<button
					type="button"
					aria-label={m['media.show']({ number: index + 1 })}
					aria-current={index === current}
					onclick={() => show(index)}
				></button>
			{/each}
		</div>
	{/if}
</div>

<style>
	.carousel {
		position: relative;
		min-width: 0;
		overflow: hidden;
		border-radius: calc(var(--radius) - 1px) calc(var(--radius) - 1px) 0 0;
		background: var(--subtle);
	}

	ul {
		position: relative;
		display: flex;
		gap: 4px;
		margin: 0;
		padding: 0;
		overflow-x: auto;
		list-style: none;
		scroll-snap-type: x mandatory;
		scrollbar-width: none;
	}

	ul > :global(li) {
		flex: 0 0 var(--slide-width);
		scroll-snap-align: start;
	}

	/*
	 * The note opens only from the middle. The sides and the top belong to the navigation,
	 * also at the ends where an arrow is hidden, so that a tap meant for it does nothing.
	 */
	.navigable ul :global(.open) {
		inset: 24px 56px 0;
	}

	.arrow,
	.dots {
		position: absolute;
		background: color-mix(in srgb, var(--surface) 75%, transparent);
		color: var(--text);
	}

	.arrow {
		top: 50%;
		display: grid;
		place-items: center;
		width: 28px;
		height: 28px;
		padding: 0;
		border: 0;
		border-radius: 50%;
		cursor: pointer;
		translate: 0 -50%;
	}

	.arrow:disabled {
		visibility: hidden;
	}

	.previous {
		left: 6px;
	}

	.next {
		right: 6px;
	}

	/* At the top: the bottom of a video holds its controls. */
	.dots {
		top: 6px;
		left: 50%;
		display: flex;
		padding: 2px 4px;
		border-radius: 999px;
		translate: -50% 0;
	}

	.dots button {
		width: 16px;
		height: 14px;
		padding: 0;
		border: 0;
		background: none;
		cursor: pointer;
	}

	.dots button::before {
		content: '';
		display: block;
		width: 8px;
		height: 8px;
		margin: auto;
		border-radius: 50%;
		background: var(--muted);
		opacity: 0.5;
	}

	.dots button[aria-current='true']::before {
		background: var(--accent);
		opacity: 1;
	}
</style>
