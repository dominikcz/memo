<!-- Shown instead of the app until the basic choices have been made. -->
<script lang="ts">
	import { m } from '../paraglide/messages.js';
	import { updateSettings } from '../state/settings.svelte.ts';
	import AccentPicker from './AccentPicker.svelte';
	import LanguagePicker from './LanguagePicker.svelte';
	import LayoutPicker from './LayoutPicker.svelte';
	import Logo from './Logo.svelte';
</script>

<svelte:head>
	<title>{m['welcome.page_title']()} - Memo</title>
</svelte:head>

<main class="page welcome">
	<div class="intro">
		<span class="big"><Logo /></span>
		<h1>{m['welcome.title']()}</h1>
		<p class="muted">{m['welcome.text']()}</p>
	</div>

	<div class="choose">
		<h2>{m['settings.language_group']()}</h2>
		<LanguagePicker />
		<h2>{m['settings.accent.title']()}</h2>
		<AccentPicker />
		<h2>{m['settings.layout.title']()}</h2>
		<LayoutPicker />
	</div>

	<button type="button" class="button primary" onclick={() => updateSettings({ onboarded: true })}>
		{m['welcome.start']()}
	</button>
</main>

<style>
	.welcome {
		display: grid;
		gap: 24px;
		max-width: 30rem;
		padding-block: calc(40px + var(--safe-top)) 40px;
	}

	.intro {
		display: grid;
		justify-items: center;
		text-align: center;
	}

	.big {
		--logo-size: 72px;
	}

	h1 {
		margin: 16px 0 0;
		font-size: 1.5rem;
	}

	.choose h2 {
		margin: 14px 0 8px;
		font-size: 0.85rem;
	}
</style>
