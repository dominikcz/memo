<!-- A “+” that adds a color to the palette, in the settings and in the note editor. -->
<script lang="ts">
	import Plus from '@lucide/svelte/icons/plus';
	import { findColorByValue, type PaletteColor } from '../domain/palette.ts';
	import { notices } from '../state/notices.svelte.ts';
	import { settings, updateSettings } from '../state/settings.svelte.ts';
	import ColorPopover from './ColorPopover.svelte';

	/** `onadd` also gets the color when the palette had it already. */
	let { onadd }: { onadd?: (color: PaletteColor) => void } = $props();

	let value = $state('#0ea5a4');

	function add() {
		let color = findColorByValue(settings.colors, value);
		if (color) notices.info('This color is in the palette already');
		else {
			color = { id: crypto.randomUUID(), value };
			updateSettings({ colors: [...settings.colors, color] });
		}
		onadd?.(color);
	}
</script>

<ColorPopover
	label="Add color"
	{value}
	onpick={(picked: string) => (value = picked)}
	buttonClass="swatch dashed"
>
	<Plus size={18} />
	{#snippet footer(popover: string)}
		<span></span>
		<button
			type="button"
			class="button primary"
			popovertarget={popover}
			popovertargetaction="hide"
			onclick={add}
		>
			<Plus size={16} /> Add
		</button>
	{/snippet}
</ColorPopover>
