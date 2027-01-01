<!-- What Memo is made of, and on what terms. -->
<script lang="ts">
	import licenses from 'virtual:licenses';
	import type { LicensedPart } from '../../../licenses.ts';
	import PageHeader from '#lib/components/PageHeader.svelte';
	import { m } from '#lib/paraglide/messages.js';
	import { closeView } from '#lib/state/navigation.ts';

	const [own, ...libraries] = JSON.parse(licenses) as LicensedPart[];
</script>

<svelte:head>
	<title>{m['licenses.title']()} - Memo</title>
</svelte:head>

{#snippet entry({ names, license, url, text }: LicensedPart)}
	<details>
		<summary>
			<span class="names">{names.join(', ')}</span>
			<span class="muted">{license}</span>
		</summary>
		{#if url}
			<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -->
			<a href={url} target="_blank" rel="external noopener">{url}</a>
		{/if}
		{#if text}<pre lang="en">{text}</pre>{/if}
	</details>
{/snippet}

<main class="page licenses">
	<PageHeader title={m['licenses.title']()} onback={closeView} />
	<p>{m['licenses.own']()}</p>
	{@render entry(own)}
	<p>{m['licenses.libraries']()}</p>
	{#each libraries as library (library.names[0])}
		{@render entry(library)}
	{/each}
</main>

<style>
	.licenses {
		max-width: 48rem;
		padding-bottom: 48px;
	}

	details {
		margin-bottom: 8px;
		border: 1px solid var(--border);
		border-radius: 8px;
		background: var(--surface);
	}

	summary {
		padding: 10px 14px;
		cursor: pointer;
	}

	.names {
		margin-right: 8px;
		overflow-wrap: anywhere;
	}

	.muted {
		font-size: 0.85rem;
	}

	a {
		display: block;
		padding-inline: 14px;
		color: var(--accent);
		overflow-wrap: anywhere;
	}

	pre {
		margin: 0;
		padding: 14px;
		font-size: 0.8rem;
		white-space: pre-wrap;
		overflow-wrap: anywhere;
	}
</style>
