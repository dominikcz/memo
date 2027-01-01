<!-- Photo, audio, video, recording and dictation: the same in both editors. -->
<script lang="ts">
	import CircleDot from '@lucide/svelte/icons/circle-dot';
	import Camera from '@lucide/svelte/icons/image-plus';
	import Mic from '@lucide/svelte/icons/mic';
	import Music from '@lucide/svelte/icons/music';
	import Video from '@lucide/svelte/icons/video';
	import { onDestroy } from 'svelte';
	import { speechLocale } from '../i18n.ts';
	import { m } from '../paraglide/messages.js';
	import { platform } from '../platform/registry.ts';
	import type { MediaKind, PickedFile, SpeechModel, SpeechPhase } from '../platform/types.ts';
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

	const { speech, capture, texts } = platform();
	const language = $derived(speechLocale(settings.dictationLanguage, navigator.languages));

	/** What the codes of the browser mean. */
	const ERRORS: Record<string, () => string> = {
		network: texts.dictationUnreachable,
		'not-allowed': m['dictation.not_allowed'],
		'service-not-allowed': m['dictation.service_not_allowed'],
		'service-blocked': m['dictation.service_blocked'],
		'microphone-blocked': m['recorder.microphone_blocked_phone'],
		'audio-capture': m['dictation.no_microphone'],
		'model-not-ready': m['dictation.model_not_ready'],
		'language-not-supported': () => m['dictation.language_not_supported']({ language })
	};

	let dictation = $state<{ phase: SpeechPhase; interim: string; local: boolean } | null>(null);
	/** Set when the service failed but the device could do the work. */
	let offer = $state(false);
	let downloading = $state(false);
	let recording = $state(false);
	let stop: (() => void) | null = null;
	let starting = false;
	let destroyed = false;
	/** The language was changed while dictating, so the session starts again once it has ended. */
	let switching = false;
	/** The setting to go back to when the language picked in the panel turns out not to work. */
	let previous: string | null = null;

	async function consented() {
		if (settings.speechConsent) return true;
		const agreed = await dialogs.ask({
			title: m['dictation.ask_title'](),
			message: texts.dictationConsent(),
			confirm: m['dictation.ask_confirm']()
		});
		if (agreed) updateSettings({ speechConsent: true });
		return agreed;
	}

	async function toggleDictation() {
		if (dictation) return halt();
		if (starting) return;
		if (!speech.supported()) return notices.error(texts.dictationUnsupported());
		await begin();
	}

	async function begin() {
		// The panel stays while the language is being switched, and closing it cancels that.
		const open = !!dictation;
		starting = true;
		offer = false;
		let model: SpeechModel;
		let asked: string;
		do {
			switching = false;
			asked = language;
			model = await speech.localModel(asked);
			// Another one may have been picked in the meantime.
		} while (asked !== language && !destroyed);
		// Recognition on the device sends nothing anywhere, so there is nothing to agree to.
		const allowed = !destroyed && (model === 'ready' || (await consented()));
		starting = false;
		if (destroyed || (open && !dictation)) return;
		if (allowed) listen(model);
		else dictation = null;
	}

	function halt() {
		switching = false;
		if (stop) stop();
		else dictation = null;
	}

	function switchLanguage(chosen: string) {
		previous ??= settings.dictationLanguage;
		updateSettings({ dictationLanguage: chosen });
		if (!stop) return;
		switching = true;
		stop();
	}

	function report(reason: string, model: SpeechModel) {
		if (reason === 'network' && model === 'downloadable') {
			offer = true;
			return;
		}
		// Firefox says that the service is not allowed when it does not know the language.
		const unknown = ['language-not-supported', 'service-not-allowed'].includes(reason);
		if (unknown && previous !== null) {
			notices.error(m['dictation.language_not_supported']({ language }));
			updateSettings({ dictationLanguage: previous });
			previous = null;
			return;
		}
		notices.error(ERRORS[reason]?.() ?? m['dictation.failed_code']({ code: reason }));
	}

	function listen(model: SpeechModel) {
		let stopped = false;
		let failed = false;
		const local = model === 'ready';
		try {
			dictation = { phase: 'starting', interim: '', local };
			const end = speech.start({
				language,
				local,
				ontext: (text) => {
					// The language works, unless these are the last words in the one before.
					if (!switching) previous = null;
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
					report(reason, model);
				},
				onend: () => {
					stop = null;
					if (switching && !failed && !destroyed) {
						switching = false;
						if (dictation) Object.assign(dictation, { phase: 'starting', interim: '' });
						void begin();
						return;
					}
					switching = false;
					previous = null;
					dictation = null;
					// Browsers end a session after a longer silence, which is easy to miss.
					if (!stopped && !failed && !destroyed) notices.info(m['dictation.ended']());
				}
			});
			stop = () => {
				stopped = true;
				end();
			};
		} catch (error) {
			dictation = null;
			notices.error(m['dictation.failed'](), error);
		}
	}

	async function download() {
		downloading = true;
		try {
			const installed = await speech.installLocalModel(language);
			if (!installed) notices.error(texts.dictationUnreachable());
			else if (!destroyed) listen('ready');
		} catch (error) {
			notices.error(m['dictation.download_failed'](), error);
		}
		downloading = false;
		offer = false;
	}

	onDestroy(() => {
		destroyed = true;
		stop?.();
	});
</script>

<ToolbarButton label={m['toolbar.add_photo']()} icon={Camera} onclick={() => onpick('image')} />
<ToolbarButton label={m['toolbar.add_audio']()} icon={Music} onclick={() => onpick('audio')} />
<ToolbarButton label={m['toolbar.add_video']()} icon={Video} onclick={() => onpick('video')} />
{#if capture.supported()}
	<ToolbarButton
		label={m['toolbar.record']()}
		icon={CircleDot}
		onclick={() => {
			// The recorder needs the microphone for itself.
			halt();
			recording = true;
		}}
	/>
{/if}
<!-- Shown even where it cannot work: there it says what to use instead. -->
<ToolbarButton
	label={m['toolbar.dictate']()}
	icon={Mic}
	pressed={!!dictation}
	onclick={toggleDictation}
/>

{#if dictation}
	<DictationPanel {...dictation} {language} onlanguage={switchLanguage} onstop={halt} />
{/if}

{#if offer}
	<div class="offer" role="alert">
		<span>{m['dictation.offer']()}</span>
		<div>
			<button type="button" class="button" onclick={() => (offer = false)}>
				{m['common.close']()}
			</button>
			<button type="button" class="button primary" disabled={downloading} onclick={download}>
				{downloading ? m['dictation.downloading']() : m['dictation.download']()}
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
