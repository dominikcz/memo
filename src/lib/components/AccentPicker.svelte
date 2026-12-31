<!-- Accent choice, shared by the first-run screen and the settings. -->
<script lang="ts">
	import Plus from '@lucide/svelte/icons/plus';
	import { ACCENTS } from '../domain/color.ts';
	import { m } from '../paraglide/messages.js';
	import { settings, updateSettings } from '../state/settings.svelte.ts';
	import ColorPopover from './ColorPopover.svelte';

	const custom = $derived(!(settings.accent in ACCENTS));
</script>

<div class="row" role="radiogroup" aria-label={m['settings.accent.title']()}>
	{#each Object.entries(ACCENTS) as [value, id] (value)}
		{const label = $derived(m[`settings.accent.${id}`]())}
		<label class="swatch" title={label}>
			<input
				type="radio"
				name="accent"
				class="visually-hidden"
				{value}
				aria-label={label}
				checked={settings.accent === value}
				onchange={() => updateSettings({ accent: value })}
			/>
			<span style:background={value}></span>
		</label>
	{/each}
	<!-- A color of one's own takes the place of the “+” and, like a choice above, gets the ring. -->
	<ColorPopover
		label={custom ? m['settings.accent.custom_selected']() : m['settings.accent.custom']()}
		value={settings.accent}
		onpick={(accent: string) => updateSettings({ accent })}
		buttonClass={custom ? 'swatch selected' : 'swatch dashed'}
		presets={false}
	>
		{#if custom}
			<span style:background={settings.accent}></span>
		{:else}
			<Plus size={18} />
		{/if}
	</ColorPopover>
</div>

<style>
	.row {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 6px;
	}
</style>
