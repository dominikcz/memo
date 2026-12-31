<!-- List or grid, shown as miniatures of the screen. -->
<script lang="ts">
	import { m } from '../paraglide/messages.js';
	import { settings, updateSettings, VIEWS } from '../state/settings.svelte.ts';

	/** Block heights of each column, in pixels. */
	const columns = {
		list: [[10, 10, 10]],
		grid: [
			[18, 10],
			[10, 22],
			[14, 12]
		]
	};
</script>

<div class="choices" role="radiogroup" aria-label={m['settings.layout.title']()}>
	{#each VIEWS as view (view)}
		<label class="choice">
			<input
				type="radio"
				name="view"
				class="visually-hidden"
				value={view}
				checked={settings.view === view}
				onchange={() => updateSettings({ view })}
			/>
			<span class="miniature" aria-hidden="true">
				{#each columns[view] as blocks, column (column)}
					<span class="column">
						{#each blocks as height, index (index)}
							<span class="block" style:height="{height}px"></span>
						{/each}
					</span>
				{/each}
			</span>
			<span>{m[`settings.layout.${view}`]()}</span>
		</label>
	{/each}
</div>

<style>
	.choice {
		align-items: center;
	}

	.miniature {
		display: flex;
		align-items: flex-start;
		gap: 4px;
		width: 96px;
		height: 56px;
		padding: 6px;
		border: 1px solid var(--border);
		border-radius: 6px;
		background: var(--bg);
	}

	.column {
		display: flex;
		flex: 1;
		flex-direction: column;
		gap: 4px;
	}

	.block {
		border-radius: 2px;
		background: var(--muted);
		opacity: 0.45;
	}
</style>
