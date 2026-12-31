<!-- Photo, audio, video, recording and dictation: the same in both editors. -->
<script lang="ts">
	import CircleDot from '@lucide/svelte/icons/circle-dot';
	import Camera from '@lucide/svelte/icons/image-plus';
	import Mic from '@lucide/svelte/icons/mic';
	import Music from '@lucide/svelte/icons/music';
	import Video from '@lucide/svelte/icons/video';
	import { onDestroy } from 'svelte';
	import { captureSupported } from '../platform/recorder.ts';
	import {
		installLocalModel,
		localModel,
		speechSupported,
		startDictation,
		type SpeechModel,
		type SpeechPhase
	} from '../platform/speech.ts';
	import type { MediaKind, PickedFile } from '../platform/types.ts';
	import { dialogs } from '../state/dialogs.svelte.ts';
	import { notices } from '../state/notices.svelte.ts';
	import { settings, updateSettings } from '../state/settings.svelte.ts';
	import DictationPanel from './DictationPanel.svelte';
	import RecorderDialog from './RecorderDialog.svelte';
	import ToolbarButton from './ToolbarButton.svelte';

	interface Props {
		onpick: (kind: MediaKind) => void;
		onrecord: (kind: MediaKind, picked: PickedFile) => void;
		ondictate: (text: string) => void;
	}

	let { onpick, onrecord, ondictate }: Props = $props();

	const ERRORS: Record<string, string> = {
		unsupported:
			'This browser cannot recognize speech. On a phone, use the microphone on the keyboard instead. Another browser, such as Chrome, may work, but it has its own, separate notes.',
		network:
			'The speech service of your browser cannot be reached. Some versions of Microsoft Edge have this problem; check the connection or try Chrome or Firefox.',
		'not-allowed': 'Access to the microphone was denied.',
		'service-not-allowed': 'The browser does not allow speech recognition.',
		'audio-capture': 'No working microphone was found.',
		'language-not-supported': `Speech recognition does not support the language of your browser (${navigator.language}).`
	};

	let dictation = $state<{ phase: SpeechPhase; interim: string; local: boolean } | null>(null);
	/** Set when the service failed but the device could do the work. */
	let offer = $state(false);
	let downloading = $state(false);
	let recording = $state(false);
	let stop: (() => void) | null = null;
	let starting = false;
	let destroyed = false;

	async function consented() {
		if (settings.speechConsent) return true;
		const agreed = await dialogs.ask({
			title: 'Use speech recognition?',
			message:
				'Dictation uses the speech recognition of your browser, which may send the recording to an online service.',
			confirm: 'Continue'
		});
		if (agreed) updateSettings({ speechConsent: true });
		return agreed;
	}

	async function toggleDictation() {
		if (stop) return stop();
		if (starting) return;
		if (!speechSupported()) return notices.error(ERRORS.unsupported);
		starting = true;
		offer = false;
		const model = await localModel();
		// Recognition on the device sends nothing anywhere, so there is nothing to agree to.
		const allowed = !destroyed && (model === 'ready' || (await consented()));
		starting = false;
		if (allowed && !destroyed) listen(model);
	}

	function listen(model: SpeechModel) {
		let stopped = false;
		let failed = false;
		const local = model === 'ready';
		try {
			dictation = { phase: 'starting', interim: '', local };
			const end = startDictation({
				local,
				ontext: (text) => {
					if (dictation?.phase === 'starting') dictation.phase = 'listening';
					ondictate(text);
				},
				oninterim: (interim) => {
					if (dictation) dictation.interim = interim;
				},
				onphase: (phase) => {
					if (dictation) dictation.phase = phase;
				},
				onerror: (reason) => {
					failed = true;
					if (reason === 'network' && model === 'downloadable') offer = true;
					else notices.error(ERRORS[reason] ?? `Dictation failed (${reason})`);
				},
				onend: () => {
					stop = null;
					dictation = null;
					// Browsers end a session after a longer silence, which is easy to miss.
					if (!stopped && !failed && !destroyed) notices.info('Dictation ended');
				}
			});
			stop = () => {
				stopped = true;
				end();
			};
		} catch (error) {
			dictation = null;
			notices.error('Dictation failed', error);
		}
	}

	async function download() {
		downloading = true;
		try {
			const installed = await installLocalModel();
			if (!installed) notices.error(ERRORS.network);
			else if (!destroyed) listen('ready');
		} catch (error) {
			notices.error('Failed to download the speech model', error);
		}
		downloading = false;
		offer = false;
	}

	onDestroy(() => {
		destroyed = true;
		stop?.();
	});
</script>

<ToolbarButton label="Add photo" icon={Camera} onclick={() => onpick('image')} />
<ToolbarButton label="Add audio" icon={Music} onclick={() => onpick('audio')} />
<ToolbarButton label="Add video" icon={Video} onclick={() => onpick('video')} />
{#if captureSupported()}
	<ToolbarButton
		label="Record"
		icon={CircleDot}
		onclick={() => {
			// The recorder needs the microphone for itself.
			stop?.();
			recording = true;
		}}
	/>
{/if}
<!-- Shown even where it cannot work: there it says what to use instead. -->
<ToolbarButton label="Dictate" icon={Mic} pressed={!!dictation} onclick={toggleDictation} />

{#if dictation}
	<DictationPanel {...dictation} onstop={() => stop?.()} />
{/if}

{#if offer}
	<div class="offer" role="alert">
		<span>
			The online speech service cannot be reached. Speech can be recognized on this device instead,
			after a one-time download of the language model.
		</span>
		<div>
			<button type="button" class="button" onclick={() => (offer = false)}>Close</button>
			<button type="button" class="button primary" disabled={downloading} onclick={download}>
				{downloading ? 'Downloading…' : 'Download'}
			</button>
		</div>
	</div>
{/if}

{#if recording}
	<RecorderDialog onsave={onrecord} onclose={() => (recording = false)} />
{/if}

<style>
	.offer {
		position: fixed;
		z-index: 9;
		bottom: max(20px, env(safe-area-inset-bottom));
		left: 50%;
		display: grid;
		gap: 10px;
		width: min(30rem, calc(100vw - 24px));
		padding: 14px;
		border: 2px solid var(--accent);
		border-radius: 16px;
		background: var(--surface);
		box-shadow: 0 8px 28px rgb(0 0 0 / 0.3);
		translate: -50% 0;
	}

	.offer div {
		display: flex;
		justify-content: flex-end;
		gap: 8px;
	}
</style>
