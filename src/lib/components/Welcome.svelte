<!-- Shown instead of the app until the basic choices have been made. -->
<script lang="ts">
	import { updateSettings } from '../state/settings.svelte.ts';
	import AccentPicker from './AccentPicker.svelte';
	import LayoutPicker from './LayoutPicker.svelte';
	import Logo from './Logo.svelte';
</script>

<svelte:head>
	<title>Welcome - Memo</title>
</svelte:head>

<main class="page welcome">
	<div class="intro">
		<span class="big"><Logo /></span>
		<h1>Welcome to Memo</h1>
		<p class="muted">
			Notes and TODO lists that stay on this device. Pick how it should look; you can change it
			later in the settings.
		</p>
	</div>

	<div class="choose">
		<h2>Accent color</h2>
		<AccentPicker />
		<h2>Layout</h2>
		<LayoutPicker />
	</div>

	<button type="button" class="button primary" onclick={() => updateSettings({ onboarded: true })}>
		Get started
	</button>
</main>

<style>
	.welcome {
		display: grid;
		gap: 24px;
		max-width: 30rem;
		padding-block: 40px;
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
