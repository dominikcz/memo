/**
 * Dictation with the speech service of the phone; a web view has no speech recognition. A service
 * listens to one phrase, so it is started again after each until it hears nothing.
 */
import { SpeechRecognition } from '@capgo/capacitor-speech-recognition';
import type { PluginListenerHandle } from '@capacitor/core';
import type { DictationOptions, Speech } from '../types.ts';

/** How long to wait for a service that does not answer, in milliseconds. */
const PATIENCE = 1500;

const SILENCE = ['NO_MATCH', 'SPEECH_TIMEOUT'];

/** The codes of Android as those of browsers, which the app knows. */
const REASONS: Record<string, string> = {
	NETWORK: 'network',
	NETWORK_TIMEOUT: 'network',
	SERVER: 'network',
	SERVER_DISCONNECTED: 'network',
	AUDIO: 'audio-capture',
	// Those of the service: the app has its own by then.
	INSUFFICIENT_PERMISSIONS: 'service-blocked',
	UNSUPPORTED_LOCALE: 'language-not-supported',
	UNKNOWN_12: 'language-not-supported',
	UNKNOWN_13: 'language-not-supported',
	MODEL_DOWNLOAD_SCHEDULED: 'model-not-ready'
};

function start({
	language,
	local,
	ontext,
	oninterim,
	onphase,
	onerror,
	onend
}: DictationOptions): () => void {
	const listeners: Promise<PluginListenerHandle>[] = [];
	let heard = '';
	let stopping = false;
	let ended = false;

	function end() {
		if (ended) return;
		ended = true;
		for (const listener of listeners) void listener.then((handle) => handle.remove());
		onend();
	}

	function fail(reason: string) {
		if (ended) return;
		if (!stopping) onerror(reason);
		end();
	}

	const listen = () =>
		SpeechRecognition.start({
			language,
			partialResults: true,
			popup: false,
			addPunctuation: true,
			useOnDeviceRecognition: local
		});

	const failed = (error: unknown) => fail(error instanceof Error ? error.message : String(error));

	/** What was heard last is the phrase, also when the service ends without confirming it. */
	function finishPhrase() {
		const phrase = heard;
		heard = '';
		oninterim('');
		if (phrase) ontext(phrase);
		if (phrase && !stopping) listen().catch(failed);
		else end();
	}

	listeners.push(
		SpeechRecognition.addListener('partialResults', ({ matches }) => {
			const text = matches?.[0]?.trim();
			if (ended || !text) return;
			heard = text;
			onphase('hearing');
			oninterim(text);
		}),
		SpeechRecognition.addListener('error', ({ code }) => {
			if (ended || SILENCE.includes(code)) return;
			if (heard) ontext(heard);
			fail(REASONS[code] ?? code);
		}),
		SpeechRecognition.addListener('listeningState', ({ state }) => {
			if (ended) return;
			if (state === 'started') onphase('listening');
			else if (state === 'stopped') finishPhrase();
		})
	);

	async function begin() {
		await Promise.all(listeners);
		const { speechRecognition } = await SpeechRecognition.requestPermissions();
		if (speechRecognition !== 'granted') fail('not-allowed');
		else if (stopping) end();
		else await listen();
	}
	begin().catch(failed);

	return () => {
		stopping = true;
		SpeechRecognition.stop().catch(end);
	};
}

export async function nativeSpeech(): Promise<Speech> {
	const { available } = await SpeechRecognition.available();
	return {
		supported: () => available,
		async localModel(language) {
			const silence = new Promise<{ available: boolean }>((resolve) =>
				setTimeout(() => resolve({ available: false }), PATIENCE)
			);
			const local = SpeechRecognition.isOnDeviceRecognitionAvailable({ language });
			// A model that is missing is downloaded when dictation starts, so there is nothing to offer.
			return (await Promise.race([local, silence])).available ? 'ready' : 'none';
		},
		installLocalModel: () => Promise.resolve(false),
		start
	};
}
