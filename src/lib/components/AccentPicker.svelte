<!-- Accent choice, shared by the first-run screen and the settings. -->
<script lang="ts">
	import { ACCENTS } from '../domain/color.ts';
	import { settings, updateSettings } from '../state/settings.svelte.ts';

	const custom = $derived(!(settings.accent in ACCENTS));
</script>

<div class="row" role="radiogroup" aria-label="Accent color">
	{#each Object.entries(ACCENTS) as [value, label] (value)}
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
	<label class={['chip', { selected: custom }]}>
		<input
			type="color"
			value={settings.accent}
			oninput={(event) => updateSettings({ accent: event.currentTarget.value })}
		/>
		Custom
	</label>
</div>

<style>
	.row {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 6px;
	}

	.selected {
		border-color: var(--accent);
		background: var(--accent-soft);
	}

	input[type='color'] {
		width: 1.6rem;
		height: 1.4rem;
		padding: 0;
		border: 0;
		background: none;
		cursor: pointer;
	}
</style>
