<!-- A button opening ready colors and a color editor for any other one. -->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import ColorPicker from 'svelte-awesome-color-picker';
	import type { Attachment } from 'svelte/attachments';
	import { isHexColor } from '../domain/color.ts';
	import { PRESET_COLORS } from '../domain/palette.ts';
	import { colorName } from '../i18n.ts';
	import { m } from '../paraglide/messages.js';

	interface Props {
		/** Accessible name of the button. */
		label: string;
		value: string;
		onpick: (value: string) => void;
		/** Shown in the button instead of a dot of the color. */
		children?: Snippet;
		buttonClass?: string;
		/** Offer the ready shades above the editor. */
		presets?: boolean;
		/** Below the editor; gets the id for a button that closes the popover. */
		footer?: Snippet<[popover: string]>;
	}

	let {
		label,
		value,
		onpick,
		children,
		buttonClass = 'swatch',
		presets = true,
		footer
	}: Props = $props();

	const id = $props.id();
	let button: HTMLButtonElement;
	let open = $state(false);

	/** Below the button, or above it when there is no room, and always within the screen. */
	function place(popover: HTMLElement) {
		if (!popover.matches(':popover-open')) return;
		const at = button.getBoundingClientRect();
		const { offsetWidth: width, offsetHeight: height } = popover;
		const below = at.bottom + 6;
		const top = below + height > innerHeight ? at.top - height - 6 : below;
		popover.style.left = `${Math.max(8, Math.min(at.left, innerWidth - width - 8))}px`;
		popover.style.top = `${Math.max(8, top)}px`;
	}

	/** Follows the size of the popover, which grows when it is filled. */
	const positioned: Attachment<HTMLElement> = (popover) => {
		const observer = new ResizeObserver(() => place(popover));
		const follow = () => place(popover);
		observer.observe(popover);
		addEventListener('scroll', follow, true);
		addEventListener('resize', follow);
		return () => {
			observer.disconnect();
			removeEventListener('scroll', follow, true);
			removeEventListener('resize', follow);
		};
	};

	/** The editor also reports unfinished input, and hex codes typed without “#”. */
	function typed(hex: string | null) {
		if (!hex) return;
		const color = (hex.startsWith('#') ? hex : `#${hex}`).toLowerCase();
		if (isHexColor(color) && color !== value) onpick(color);
	}
</script>

<button
	bind:this={button}
	type="button"
	class={buttonClass}
	aria-label={label}
	title={label}
	aria-haspopup="dialog"
	aria-expanded={open}
	popovertarget={id}
>
	{#if children}
		{@render children()}
	{:else}
		<span style:background={value}></span>
	{/if}
</button>

<div
	{id}
	popover="auto"
	class="color-popover"
	role="dialog"
	aria-label={label}
	ontoggle={(event) => (open = event.newState === 'open')}
	{@attach positioned}
>
	{#if open}
		{#if presets}
			<div class="presets" role="group" aria-label={m['settings.colors.ready']()}>
				{#each Object.keys(PRESET_COLORS) as preset (preset)}
					{const name = $derived(colorName(preset))}
					<button
						type="button"
						class="preset"
						style:background={preset}
						aria-label={name}
						title={name}
						aria-pressed={preset === value.toLowerCase()}
						onclick={() => onpick(preset)}
					></button>
				{/each}
			</div>
		{/if}
		<ColorPicker
			hex={value}
			label=""
			texts={{
				label: {
					h: m['settings.colors.hue'](),
					s: m['settings.colors.saturation'](),
					v: m['settings.colors.brightness'](),
					hex: m['settings.colors.hex']()
				}
			}}
			isDialog={false}
			isAlpha={false}
			textInputModes={['hex']}
			sliderDirection="horizontal"
			onInput={({ hex }) => typed(hex)}
		/>
		{#if footer}
			<div class="footer">{@render footer(id)}</div>
		{/if}
	{/if}
</div>

<style>
	.footer {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 8px;
		margin-top: 10px;
		padding-top: 10px;
		border-top: 1px solid var(--border);
	}

	.color-popover {
		position: fixed;
		inset: auto;
		width: 16rem;
		max-height: calc(100vh - 16px);
		margin: 0;
		padding: 10px;
		border: 1px solid var(--border);
		border-radius: var(--radius);
		background: var(--surface);
		box-shadow: 0 8px 28px rgb(0 0 0 / 0.3);
		color: var(--text);
		--cp-bg-color: var(--surface);
		--cp-border-color: var(--border);
		--cp-text-color: var(--text);
		--cp-input-color: var(--subtle);
		--cp-button-hover-color: var(--border);
		--focus-color: var(--accent);
		--picker-width: 14.75rem;
		--picker-height: 10rem;
		--slider-width: 16px;
	}

	.presets {
		display: grid;
		grid-template-columns: repeat(8, 1fr);
		gap: 4px;
		margin-bottom: 10px;
	}

	.preset {
		aspect-ratio: 1;
		padding: 0;
		border: 1px solid var(--border);
		border-radius: 50%;
		cursor: pointer;
	}

	.preset[aria-pressed='true'] {
		box-shadow:
			0 0 0 2px var(--surface),
			0 0 0 4px var(--text);
	}

	/* The editor brings its own frame, and names the only format of its text field. */
	.color-popover :global(.wrapper) {
		display: block;
		width: var(--picker-width);
		margin: 0;
		padding: 0;
		border: 0;
	}

	/* Otherwise the hue slider and the text field line up next to the shades. */
	.color-popover :global(.color-picker .h) {
		display: flex;
	}

	.color-popover :global(.button-like) {
		display: none;
	}
</style>
