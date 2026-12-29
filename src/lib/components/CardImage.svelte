<script lang="ts">
	import ImageOff from '@lucide/svelte/icons/image-off';
	import { attachmentId } from '../markdown/attachments.ts';
	import { mediaResolver } from '../platform/web.ts';

	let { src, alt }: { src: string; alt: string } = $props();

	const id = $derived(attachmentId(src));
	const media = $derived(id === null ? null : mediaResolver.resolve(id));
</script>

{#snippet thumbnail(url: string)}
	<img src={url} {alt} loading="lazy" />
{/snippet}

<!-- The card is a link, so instead of buttons we only describe the problem. -->
{#snippet problem(message: string)}
	<span class="problem">
		<ImageOff size={18} />
		{message}
	</span>
{/snippet}

{#if media === null}
	{@render thumbnail(src)}
{:else}
	{#await media}
		<span class="loading"></span>
	{:then state}
		{#if state.status === 'ready'}
			{@render thumbnail(state.url)}
		{:else if state.status === 'permission'}
			{@render problem('Open the note to restore access to the image')}
		{:else}
			{@render problem(state.message)}
		{/if}
	{:catch}
		{@render problem('Failed to load the image')}
	{/await}
{/if}

<style>
	img,
	.loading {
		display: block;
		width: 100%;
		height: 9rem;
		border-radius: 6px;
		background: var(--subtle);
		object-fit: cover;
	}

	.problem {
		display: flex;
		align-items: center;
		gap: 8px;
		padding: 8px;
		border-radius: 6px;
		background: var(--subtle);
		color: var(--muted);
		font-size: 0.8rem;
	}
</style>
