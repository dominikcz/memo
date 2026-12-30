<!-- Photo, audio, video and dictation: the same in both editors. -->
<script lang="ts">
	import Camera from '@lucide/svelte/icons/image-plus';
	import Mic from '@lucide/svelte/icons/mic';
	import Music from '@lucide/svelte/icons/music';
	import Video from '@lucide/svelte/icons/video';
	import { onDestroy } from 'svelte';
	import { speechSupported, startDictation } from '../platform/speech.ts';
	import type { MediaKind } from '../platform/types.ts';
	import { notices } from '../state/notices.svelte.ts';
	import { settings, updateSettings } from '../state/settings.svelte.ts';
	import ToolbarButton from './ToolbarButton.svelte';

	interface Props {
		onpick: (kind: MediaKind) => void;
		ondictate: (text: string) => void;
	}

	let { onpick, ondictate }: Props = $props();

	let stop = $state.raw<(() => void) | null>(null);

	function toggleDictation() {
		if (stop) return stop();
		if (!settings.speechConsent) {
			const agreed = confirm(
				'Dictation uses the speech recognition of your browser, which may send the recording to an online service. Continue?'
			);
			if (!agreed) return;
			updateSettings({ speechConsent: true });
		}
		try {
			stop = startDictation({
				ontext: ondictate,
				onerror: (reason) => notices.error(`Dictation failed (${reason})`),
				onend: () => (stop = null)
			});
		} catch (error) {
			notices.error('Dictation failed', error);
		}
	}

	onDestroy(() => stop?.());
</script>

<ToolbarButton label="Add photo" icon={Camera} onclick={() => onpick('image')} />
<ToolbarButton label="Add audio" icon={Music} onclick={() => onpick('audio')} />
<ToolbarButton label="Add video" icon={Video} onclick={() => onpick('video')} />
{#if speechSupported()}
	<ToolbarButton label="Dictate" icon={Mic} pressed={!!stop} onclick={toggleDictation} />
{/if}
