<script lang="ts">
	import ShieldCheck from '@lucide/svelte/icons/shield-check';
	import PageHeader from '#lib/components/PageHeader.svelte';
	import { closeView } from '#lib/state/navigation.ts';
	import { FONTS, settings, SIZES, THEMES, updateSettings } from '#lib/state/settings.svelte.ts';
</script>

<svelte:head>
	<title>Settings - Memo</title>
</svelte:head>

<main class="page">
	<PageHeader title="Settings" onback={closeView} />

	<p class="privacy">
		<ShieldCheck size={24} />
		<span>
			Memo works locally and privately. Notes stay on this device - no account, no cloud and no
			tracking.
		</span>
	</p>

	<div class="fields">
		<label>
			Theme
			<select bind:value={() => settings.theme, (theme) => updateSettings({ theme })}>
				{#each Object.entries(THEMES) as [value, label] (value)}
					<option {value}>{label}</option>
				{/each}
			</select>
		</label>

		<label>
			Font
			<select bind:value={() => settings.font, (font) => updateSettings({ font })}>
				{#each Object.entries(FONTS) as [value, label] (value)}
					<option {value}>{label}</option>
				{/each}
			</select>
		</label>

		<label>
			Font size
			<select bind:value={() => settings.size, (size) => updateSettings({ size })}>
				{#each Object.entries(SIZES) as [value, label] (value)}
					<option value={Number(value)}>{label}</option>
				{/each}
			</select>
		</label>
	</div>
</main>

<style>
	.privacy {
		display: flex;
		gap: 12px;
		margin: 0 0 24px;
		padding: 14px;
		border: 1px solid var(--border);
		border-radius: var(--radius);
		background: var(--surface);
	}

	.privacy :global(svg) {
		flex: none;
		color: var(--accent);
	}

	.fields {
		display: grid;
		gap: 14px;
		max-width: 20rem;
	}

	label {
		display: grid;
		gap: 4px;
	}
</style>
