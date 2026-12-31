<!-- A button with a menu of labelled actions or choices below it. -->
<script lang="ts" generics="T extends string">
	import Check from '@lucide/svelte/icons/check';
	import { tick, type Snippet } from 'svelte';
	import type { MenuItem } from './menu.ts';

	interface Props {
		/** Accessible name of the button. */
		label: string;
		/** Accessible name of the menu. */
		menuLabel: string;
		items: readonly MenuItem<T>[];
		onchoose: (value: T) => void;
		children: Snippet;
		buttonClass: 'button' | 'icon-button';
		disabled?: boolean;
	}

	let { label, menuLabel, items, onchoose, children, buttonClass, disabled }: Props = $props();

	let open = $state(false);
	let root: HTMLDivElement;
	let toggle: HTMLButtonElement;

	const buttons = () => [...root.querySelectorAll<HTMLButtonElement>('.menu button')];

	async function show() {
		open = true;
		await tick();
		buttons()[
			Math.max(
				0,
				items.findIndex((item) => item.checked)
			)
		]?.focus();
	}

	function close() {
		open = false;
		toggle.focus();
	}

	function choose(value: T) {
		// Closed first: what is chosen may move the focus elsewhere.
		close();
		onchoose(value);
	}

	function onkeydown(event: KeyboardEvent) {
		if (!open) return;
		if (event.key === 'Escape') {
			event.preventDefault();
			return close();
		}
		const step = { ArrowDown: 1, ArrowUp: -1 }[event.key];
		if (!step) return;
		event.preventDefault();
		const all = buttons();
		const at = all.indexOf(document.activeElement as HTMLButtonElement);
		all[(at + step + all.length) % all.length]?.focus();
	}
</script>

<svelte:window
	onpointerdown={(event: PointerEvent) => {
		if (open && !root.contains(event.target as Node)) open = false;
	}}
/>

<!-- svelte-ignore a11y_no_static_element_interactions -->
<div
	class="dropdown"
	bind:this={root}
	{onkeydown}
	onfocusout={(event) => {
		if (event.relatedTarget && !root.contains(event.relatedTarget as Node)) open = false;
	}}
>
	<button
		type="button"
		class={buttonClass}
		bind:this={toggle}
		aria-haspopup="menu"
		aria-expanded={open}
		aria-label={label}
		title={label}
		{disabled}
		onclick={() => (open ? close() : show())}
	>
		{@render children()}
	</button>
	{#if open}
		<div class="menu" role="menu" aria-label={menuLabel}>
			{#each items as { value, label, icon: Icon, checked, danger } (value)}
				<button
					type="button"
					class={{ danger }}
					role={checked === undefined ? 'menuitem' : 'menuitemradio'}
					aria-checked={checked}
					onclick={() => choose(value)}
				>
					<Icon size={18} />
					<span>{label}</span>
					{#if checked}<Check size={16} />{/if}
				</button>
			{/each}
		</div>
	{/if}
</div>

<style>
	.dropdown {
		position: relative;
		flex: none;
	}

	.menu {
		position: absolute;
		top: calc(100% + 4px);
		right: 0;
		z-index: 5;
		display: grid;
		min-width: 12rem;
		padding: 4px;
		border: 1px solid var(--border);
		border-radius: var(--radius);
		background: var(--surface);
		box-shadow: 0 8px 24px rgb(0 0 0 / 0.2);
	}

	.menu button {
		display: flex;
		align-items: center;
		gap: 10px;
		min-height: 44px;
		padding: 8px 10px;
		border: 0;
		border-radius: 6px;
		background: none;
		text-align: left;
		white-space: nowrap;
		cursor: pointer;
	}

	.menu button span {
		flex: 1;
	}

	.menu button:hover,
	.menu button:focus-visible {
		background: var(--subtle);
	}

	.menu button[aria-checked='true'] {
		color: var(--accent);
	}

	.menu button.danger {
		color: var(--danger);
	}
</style>
