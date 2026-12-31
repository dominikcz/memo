<!-- Appearance of the main screen. -->
<script lang="ts">
	import Mic from '@lucide/svelte/icons/mic';
	import Plus from '@lucide/svelte/icons/plus';
	import { ACCENTS } from '../../domain/color.ts';
	import { NOTE_VIEWS, SORT_MODES, sortNotes, type NoteView } from '../../domain/list.ts';
	import { dictationLanguages, LANGUAGE_OF_APP, LANGUAGES } from '../../i18n.ts';
	import { m } from '../../paraglide/messages.js';
	import { listView } from '../../state/list-view.svelte.ts';
	import { settings, THEMES, updateSettings, VIEWS } from '../../state/settings.svelte.ts';
	import AccentPicker from '../AccentPicker.svelte';
	import LanguagePicker from '../LanguagePicker.svelte';
	import LayoutPicker from '../LayoutPicker.svelte';
	import Logo from '../Logo.svelte';
	import { VIEW_ICONS } from '../view-icons.ts';
	import Setting from './Setting.svelte';
	import SettingGroup from './SettingGroup.svelte';
	import { sortedNotes } from './samples.ts';

	/** “Language” in every language, for someone who does not know the one in use. */
	const LANGUAGE_WORDS = 'Language Jazyk Sprache Langue Język Мова';

	const spoken = $derived(dictationLanguages());
	const viewHint = $derived(m[`settings.home_view.${settings.homeView}_hint`]());

	function setHomeView(homeView: NoteView) {
		updateSettings({ homeView });
		// The new default shows right away, instead of the view picked earlier.
		listView.view = null;
	}
</script>

<SettingGroup label={m['settings.language_group']()}>
	<Setting
		title={m['settings.language.title']()}
		description={m['settings.language.text']()}
		keywords={[LANGUAGE_WORDS, ...Object.values(LANGUAGES)].join(' ')}
	>
		<div><LanguagePicker /></div>
	</Setting>

	<Setting
		title={m['settings.dictation.title']()}
		description={m['settings.dictation.text']()}
		keywords={spoken.map(({ name }) => name).join(' ')}
	>
		<label class="dictation">
			<Mic size={20} />
			<select
				aria-label={m['settings.dictation.title']()}
				value={settings.dictationLanguage}
				onchange={(event) => updateSettings({ dictationLanguage: event.currentTarget.value })}
			>
				<option value={LANGUAGE_OF_APP}>{m['settings.dictation.app']()}</option>
				{#each spoken as { tag, name } (tag)}
					<option value={tag} lang={tag}>{name}</option>
				{/each}
			</select>
		</label>
	</Setting>
</SettingGroup>

<Setting
	title={m['settings.theme.title']()}
	description={m['settings.theme.text']()}
	keywords={THEMES.map((theme) => m[`settings.theme.${theme}`]()).join(' ')}
>
	<div class="choices" role="radiogroup" aria-label={m['settings.theme.title']()}>
		{#each THEMES as theme (theme)}
			<label class="choice tile">
				<input
					type="radio"
					name="theme"
					class="visually-hidden"
					value={theme}
					checked={settings.theme === theme}
					onchange={() => updateSettings({ theme })}
				/>
				<span class="screen {theme}" aria-hidden="true"><span></span><span></span></span>
				<span>{m[`settings.theme.${theme}`]()}</span>
			</label>
		{/each}
	</div>
</Setting>

<Setting
	title={m['settings.accent.title']()}
	description={m['settings.accent.text']()}
	keywords={[
		...Object.values(ACCENTS).map((id) => m[`settings.accent.${id}`]()),
		m['settings.accent.custom_keyword']()
	].join(' ')}
>
	<AccentPicker />
	{#snippet preview()}
		<div class="accent-preview" inert>
			<Logo />
			<strong>Memo</strong>
			<span class="chip selected">{m['settings.accent.sample_label']()}</span>
			<input type="checkbox" checked />
			<span class="button primary">{m['settings.accent.sample_button']()}</span>
			<span class="sample-fab"><Plus size={20} /></span>
		</div>
	{/snippet}
</Setting>

<Setting
	title={m['settings.layout.title']()}
	description={m['settings.layout.text']()}
	keywords={VIEWS.map((view) => m[`settings.layout.${view}`]()).join(' ')}
>
	<LayoutPicker />
</Setting>

<Setting
	title={m['settings.sort.title']()}
	description={m['settings.sort.text']()}
	keywords={SORT_MODES.flatMap((mode) => [
		m[`settings.sort.${mode}`](),
		m[`settings.sort.${mode}_hint`]()
	]).join(' ')}
>
	<div class="stack" role="radiogroup" aria-label={m['settings.sort.title']()}>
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
					{m[`settings.sort.${mode}`]()}
					<small>{m[`settings.sort.${mode}_hint`]()}</small>
				</span>
			</label>
		{/each}
	</div>
	{#snippet preview()}
		<ol class="order" aria-label={m['settings.sort.preview']()}>
			{#each sortNotes(sortedNotes(), settings.sort) as note (note.id)}
				<li>{note.title}</li>
			{/each}
		</ol>
	{/snippet}
</Setting>

<Setting
	title={m['settings.home_view.title']()}
	description={m['settings.home_view.text']()}
	keywords={[...NOTE_VIEWS.map((view) => m[`views.${view}`]()), viewHint].join(' ')}
>
	<div class="choices" role="radiogroup" aria-label={m['settings.home_view.title']()}>
		{#each NOTE_VIEWS as view (view)}
			{const Icon = $derived(VIEW_ICONS[view])}
			<label class="choice tile">
				<input
					type="radio"
					name="home-view"
					class="visually-hidden"
					value={view}
					checked={settings.homeView === view}
					onchange={() => setHomeView(view)}
				/>
				<Icon size={20} />
				<span>{m[`views.${view}`]()}</span>
			</label>
		{/each}
	</div>
	<p class="hint">{viewHint}</p>
</Setting>

<style>
	.dictation {
		display: flex;
		align-items: center;
		gap: 8px;
	}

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
