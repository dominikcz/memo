<!-- Appearance of the main screen. -->
<script lang="ts">
	import Plus from '@lucide/svelte/icons/plus';
	import { ACCENTS } from '../../domain/color.ts';
	import {
		NOTE_VIEWS,
		SORT_LABELS,
		SORT_MODES,
		sortNotes,
		type NoteView
	} from '../../domain/list.ts';
	import { listView } from '../../state/list-view.svelte.ts';
	import { settings, THEMES, updateSettings, VIEWS } from '../../state/settings.svelte.ts';
	import AccentPicker from '../AccentPicker.svelte';
	import LayoutPicker from '../LayoutPicker.svelte';
	import Logo from '../Logo.svelte';
	import { VIEW_ICONS } from '../view-icons.ts';
	import Setting from './Setting.svelte';
	import { sortedNotes } from './samples.ts';

	const SORT_HINTS = {
		created: 'The newest notes on top.',
		updated: 'The notes changed last on top.',
		important: 'Starred notes on top, then the recently changed ones.',
		deadline: 'The nearest due date on top; notes without one at the end.'
	};

	const VIEW_HINTS: Record<NoteView, string> = {
		notes: 'All notes that are not archived or deleted.',
		important: 'Starred notes and unfinished starred tasks.',
		reminders: 'Notes with a due date still waiting.',
		archived: 'Notes put aside.',
		deleted: 'The trash.'
	};

	function setHomeView(homeView: NoteView) {
		updateSettings({ homeView });
		// The new default shows right away, instead of the view picked earlier.
		listView.view = null;
	}
</script>

<Setting
	title="Color scheme"
	description="Light, dark or following the device."
	keywords={Object.values(THEMES).join(' ')}
>
	<div class="choices" role="radiogroup" aria-label="Color scheme">
		{#each Object.entries(THEMES) as [value, label] (value)}
			{const theme = $derived(value as keyof typeof THEMES)}
			<label class="choice tile">
				<input
					type="radio"
					name="theme"
					class="visually-hidden"
					{value}
					checked={settings.theme === theme}
					onchange={() => updateSettings({ theme })}
				/>
				<span class="screen {theme}" aria-hidden="true"><span></span><span></span></span>
				<span>{label}</span>
			</label>
		{/each}
	</div>
</Setting>

<Setting
	title="Accent color"
	description="Used for buttons, links and selections. The shade is adjusted to stay readable."
	keywords={[...Object.values(ACCENTS), 'Custom'].join(' ')}
>
	<AccentPicker />
	{#snippet preview()}
		<div class="accent-preview" inert>
			<Logo />
			<strong>Memo</strong>
			<span class="chip selected">Label</span>
			<input type="checkbox" checked />
			<span class="button primary">Button</span>
			<span class="sample-fab"><Plus size={20} /></span>
		</div>
	{/snippet}
</Setting>

<Setting
	title="Layout"
	description="One column, or a grid of cards of different heights."
	keywords={Object.values(VIEWS).join(' ')}
>
	<LayoutPicker />
</Setting>

<Setting
	title="Sort order"
	description="The order of notes on the main screen."
	keywords={[...Object.values(SORT_LABELS), ...Object.values(SORT_HINTS)].join(' ')}
>
	<div class="stack" role="radiogroup" aria-label="Sort order">
		{#each SORT_MODES as mode (mode)}
			<label class="option">
				<input
					type="radio"
					name="sort"
					value={mode}
					checked={settings.sort === mode}
					onchange={() => updateSettings({ sort: mode })}
				/>
				<span>
					{SORT_LABELS[mode]}
					<small>{SORT_HINTS[mode]}</small>
				</span>
			</label>
		{/each}
	</div>
	{#snippet preview()}
		<ol class="order" aria-label="Sort order preview">
			{#each sortNotes(sortedNotes, settings.sort) as note (note.id)}
				<li>{note.title}</li>
			{/each}
		</ol>
	{/snippet}
</Setting>

<Setting
	title="Default view"
	description="The view the main screen opens with."
	keywords={[...Object.values(NOTE_VIEWS), VIEW_HINTS[settings.homeView]].join(' ')}
>
	<div class="choices" role="radiogroup" aria-label="Default view">
		{#each Object.entries(NOTE_VIEWS) as [value, label] (value)}
			{const Icon = $derived(VIEW_ICONS[value as NoteView])}
			<label class="choice tile">
				<input
					type="radio"
					name="home-view"
					class="visually-hidden"
					{value}
					checked={settings.homeView === value}
					onchange={() => setHomeView(value as NoteView)}
				/>
				<Icon size={20} />
				<span>{label}</span>
			</label>
		{/each}
	</div>
	<p class="hint">{VIEW_HINTS[settings.homeView]}</p>
</Setting>

<style>
	.tile {
		align-items: center;
		min-width: 5.5rem;
	}

	.screen {
		display: flex;
		flex-direction: column;
		gap: 5px;
		width: 72px;
		height: 44px;
		padding: 8px;
		border: 1px solid var(--border);
		border-radius: 6px;
	}

	.screen span {
		height: 6px;
		border-radius: 3px;
		background: #8b8b92;
	}

	.screen.light {
		background: #f5f5f2;
	}

	.screen.dark {
		background: #131316;
	}

	.screen.system {
		background: linear-gradient(115deg, #f5f5f2 50%, #131316 50%);
	}

	.accent-preview {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 12px;
	}

	.accent-preview input {
		width: 1.1rem;
		height: 1.1rem;
	}

	.selected {
		border-color: var(--accent);
		background: var(--accent-soft);
	}

	.sample-fab {
		display: grid;
		place-items: center;
		width: 40px;
		height: 40px;
		border-radius: 12px;
		background: var(--accent);
		color: var(--accent-text);
	}

	.order {
		margin: 0;
		padding-left: 1.4rem;
	}

	.hint {
		margin: 0;
		color: var(--muted);
		font-size: 0.875rem;
	}
</style>
