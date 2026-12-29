<script lang="ts">
	import { mediaResolver } from '../platform/web.ts';
	import type { MediaState } from '../platform/types.ts';

	let { id, name }: { id: string; name: string } = $props();

	const loaded = $derived(mediaResolver.resolve(id));
	let granted = $state.raw<MediaState | null>(null);
</script>

<li>
	{#await loaded}
		<span>Loading…</span>
	{:then initial}
		{const media = $derived(granted ?? initial)}
		<span class="name">{name || (media.status !== 'error' ? media.name : '')}</span>
		{#if media.status === 'error'}
			<span role="alert" class="error">{media.message}</span>
		{:else if media.status === 'permission'}
			<button type="button" class="button" onclick={async () => (granted = await media.request())}>
				Restore file access
			</button>
		{:else if media.mimeType.startsWith('audio/')}
			<audio controls src={media.url} aria-label={name}></audio>
		{:else if media.mimeType.startsWith('video/')}
			<!-- svelte-ignore a11y_media_has_caption -->
			<video controls src={media.url} aria-label={name}></video>
		{:else}
			<!-- A `blob:` address is a file to download, not an app route. -->
			<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -->
			<a href={media.url} download={media.name}>Download file</a>
		{/if}
	{:catch error}
		<span role="alert" class="error">Failed to load the attachment: {String(error)}</span>
	{/await}
</li>

<style>
	li {
		display: grid;
		gap: 6px;
		justify-items: start;
	}

	.name {
		color: var(--muted);
		font-size: 0.85rem;
		overflow-wrap: anywhere;
	}

	audio,
	video {
		width: 100%;
		max-height: 60vh;
	}

	.error {
		color: var(--danger);
	}
</style>
