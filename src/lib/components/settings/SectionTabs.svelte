<!--
	Links to the sections of the settings that act like tabs: the one of the section on screen
	is filled. They do not follow their address, or “Back” would walk through the sections.
-->
<script lang="ts">
	import { tick } from 'svelte';
	import type { Attachment } from 'svelte/attachments';
	import { m } from '../../paraglide/messages.js';
	import { collapsedSections } from '../../state/settings-view.svelte.ts';
	import { scrollBehavior } from './scroll.ts';

	interface Section {
		id: string;
		title: string;
		/** A shorter title, for all of the tabs to fit in one row on a wide screen. */
		tab?: string;
	}

	let { sections }: { sections: readonly Section[] } = $props();

	let active = $state('');
	/** The tab picked last, until the user scrolls by themselves. */
	let chosen: string | null = null;

	const element = (id: string) => document.getElementById(id);

	/** The last section that has got up to where a tab takes it. */
	function track() {
		const passed = sections.filter(({ id }) => {
			const section = element(id);
			if (!section) return false;
			const landing = parseFloat(getComputedStyle(section).scrollMarginTop);
			return section.getBoundingClientRect().top <= landing + 24;
		});
		const atEnd = scrollY > 0 && innerHeight + scrollY >= document.documentElement.scrollHeight - 2;
		// The last sections may be too short to get that far up.
		const current = atEnd ? (chosen ?? sections.at(-1)?.id) : passed.at(-1)?.id;
		active = current ?? sections[0].id;
	}

	const forget = () => (chosen = null);

	async function show(event: MouseEvent, id: string) {
		event.preventDefault();
		chosen = id;
		collapsedSections.delete(id);
		await tick();
		const section = element(id);
		section?.querySelector<HTMLElement>('h2 button')?.focus({ preventScroll: true });
		section?.scrollIntoView({ behavior: scrollBehavior() });
		track();
	}

	/** Folding and settings like the layout move the sections without any scrolling. */
	const follow: Attachment<HTMLElement> = () => {
		const observer = new ResizeObserver(track);
		observer.observe(document.body);
		return () => observer.disconnect();
	};

	/** Where the row of tabs is scrolled sideways, keeps the current one in sight. */
	const reveal: Attachment<HTMLElement> = (tab) => {
		const row = tab.parentElement!;
		row.scrollTo({
			left: tab.offsetLeft - (row.clientWidth - tab.offsetWidth) / 2,
			behavior: scrollBehavior()
		});
	};
</script>

<svelte:window onscroll={track} onwheel={forget} ontouchstart={forget} onkeydown={forget} />

<nav aria-label={m['settings.on_this_page']()} {@attach follow}>
	{#each sections as { id, title, tab } (id)}
		<a
			class="chip"
			href="#{id}"
			aria-current={active === id ? 'location' : undefined}
			onclick={(event) => show(event, id)}
			{@attach active === id && reveal}
		>
			{tab ?? title}
		</a>
	{/each}
</nav>

<style>
	/* One row, scrolled sideways on a phone: it stays on screen, so it has to be low. */
	nav {
		position: relative;
		display: flex;
		gap: 6px;
		/* Reaches the edges of the screen; the padding also leaves room for the focus outline. */
		margin: -3px calc(-1 * var(--page-gutter));
		padding: 3px var(--page-gutter);
		overflow-x: auto;
		scrollbar-width: none;
	}

	a {
		flex: none;
		color: var(--accent);
		text-decoration: none;
		white-space: nowrap;
	}

	a:hover {
		border-color: var(--accent);
		background: var(--accent-soft);
	}

	a[aria-current] {
		border-color: var(--accent);
		background: var(--accent);
		color: var(--accent-text);
	}
</style>
