<script lang="ts">
	import X from '@lucide/svelte/icons/x';
	import { attachmentId } from '../markdown/attachments.ts';
	import { m } from '../paraglide/messages.js';
	import { platform } from '../platform/registry.ts';
	import type { MediaState } from '../platform/types.ts';
	import { repairStored } from '../storage/recordings.ts';

	interface Props {
		url: string;
		name: string;
		/** On a card: pictures are cropped to fill the slide and open the note. */
		href?: string;
		onremove?: () => void;
	}

	let { url, name, href, onremove }: Props = $props();

	const id = $derived(attachmentId(url));
	const loaded = $derived(id === null ? null : platform().media.resolve(id));
	let granted = $state.raw<MediaState | null>(null);

	let played = $state(false);
	let failed = false;

	/** A recording of Firefox stored before such were repaired; once it is, it goes on playing. */
	async function repair() {
		if (failed || id === null) return;
		failed = true;
		try {
			const { attachments, media } = platform();
			const state = await repairStored(id, attachments, media);
			if (state) granted = state;
		} catch (error) {
			console.warn('Cannot repair a recording', error);
		}
	}
</script>

{#snippet picture(src: string)}
	<!-- On a card neither can be dragged: Android would start it in place of a long press. -->
	<img
		{src}
		alt={name}
		loading={href ? 'lazy' : undefined}
		draggable={href ? 'false' : undefined}
	/>
	{#if href}
		<!-- A layer of its own, so that the carousel can keep it clear of its navigation. -->
		<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -->
		<a class="open" {href} tabindex="-1" draggable="false" aria-label={m['card.open']()}></a>
	{/if}
{/snippet}

<li class={{ slide: !!href }}>
	{#if loaded === null}
		{@render picture(url)}
	{:else}
		{#await loaded}
			<span>{m['common.loading']()}</span>
		{:then initial}
			{const media = $derived(granted ?? initial)}
			{#if media.status === 'error'}
				<span role="alert" class="error">{media.message}</span>
			{:else if media.status === 'permission'}
				<button
					type="button"
					class="button"
					onclick={async () => (granted = await media.request())}
				>
					{m['media.restore_access']()}
				</button>
			{:else if media.mimeType.startsWith('image/')}
				{@render picture(media.url)}
			{:else if media.mimeType.startsWith('audio/')}
				<!-- By itself only after a repair, when the user has already pressed “play”. -->
				<!-- svelte-ignore a11y_autoplay -->
				<audio
					controls
					src={media.url}
					aria-label={name}
					autoplay={played}
					onplay={() => (played = true)}
					onerror={repair}
				></audio>
			{:else if media.mimeType.startsWith('video/')}
				<!-- svelte-ignore a11y_media_has_caption, a11y_autoplay -->
				<video
					controls
					src={media.url}
					aria-label={name}
					autoplay={played}
					onplay={() => (played = true)}
					onerror={repair}
				></video>
			{:else}
				<!-- A `blob:` address is a file to download, not an app route. -->
				<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -->
				<a href={media.url} download={media.name}>{m['media.download']()}</a>
			{/if}
		{:catch error}
			<span role="alert" class="error">
				{m['errors.load_attachment']({ reason: String(error) })}
			</span>
		{/await}
	{/if}
	<div class="caption">
		<span class="name">{name}</span>
		{#if onremove}
			<button
				type="button"
				class="icon-button"
				aria-label={m['media.remove']({ name })}
				onclick={onremove}
			>
				<X size={16} />
			</button>
		{/if}
	</div>
</li>

<style>
	li {
		display: grid;
		gap: 6px;
		align-content: start;
		justify-items: start;
		min-width: 0;
	}

	.caption {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 8px;
		width: 100%;
	}

	.name {
		color: var(--muted);
		font-size: 0.85em;
		overflow-wrap: anywhere;
	}

	img {
		width: 100%;
		height: 9rem;
		border-radius: 6px;
		background: var(--subtle);
		object-fit: contain;
	}

	.open {
		position: absolute;
		inset: 0;
	}

	/* A slide of a card: media fill it, the rest keeps clear of the arrows. */
	.slide {
		position: relative;
		height: var(--media-height);
		align-content: center;
		justify-items: stretch;
		gap: 4px;
		overflow: hidden;
	}

	.slide img {
		height: 100%;
		border-radius: 0;
		object-fit: cover;
	}

	.slide video {
		height: var(--media-height);
		object-fit: contain;
	}

	/* On a card a picture or a video speaks for itself; only the rest is named. */
	.slide img ~ .caption,
	.slide video ~ .caption {
		display: none;
	}

	.slide audio,
	.slide .caption,
	.slide .error,
	.slide > .button {
		justify-self: center;
		width: calc(100% - 5rem);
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
