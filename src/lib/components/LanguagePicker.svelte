<!-- The language of the app, each by its own name; for the first-run screen and the settings. -->
<script lang="ts">
	import Languages from '@lucide/svelte/icons/languages';
	import { LANGUAGES } from '../i18n.ts';
	import { m } from '../paraglide/messages.js';
	import type { Locale } from '../paraglide/runtime.js';
	import { settings, updateSettings } from '../state/settings.svelte.ts';
</script>

<label class="language">
	<Languages size={20} />
	<select
		aria-label={m['settings.language.title']()}
		value={settings.language}
		onchange={(event) => updateSettings({ language: event.currentTarget.value as Locale })}
	>
		{#each Object.entries(LANGUAGES) as [locale, name] (locale)}
			<option value={locale} lang={locale}>{name}</option>
		{/each}
	</select>
</label>

<style>
	.language {
		display: inline-flex;
		align-items: center;
		gap: 8px;
	}
</style>
