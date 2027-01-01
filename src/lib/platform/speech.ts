/** Dictation with the speech recognition built into the browser. */
type Availability = 'unavailable' | 'downloadable' | 'downloading' | 'available';
import { onAndroid } from './browser.ts';
import type { DictationOptions, Speech, SpeechModel } from './types.ts';

interface LocalOptions {
	langs: string[];
	processLocally: boolean;
}

interface Alternatives extends ArrayLike<{ transcript: string }> {
	isFinal?: boolean;
}

interface Recognition {
	continuous: boolean;
	interimResults: boolean;
	lang: string;
	processLocally?: boolean;
	onaudiostart: (() => void) | null;
	onspeechstart: (() => void) | null;
	onspeechend: (() => void) | null;
	onresult: ((event: { resultIndex: number; results: ArrayLike<Alternatives> }) => void) | null;
	onerror: ((event: { error: string }) => void) | null;
	onend: (() => void) | null;
	start(): void;
	stop(): void;
}

interface RecognitionConstructor {
	new (): Recognition;
	available?(options: LocalOptions): Promise<Availability>;
	install?(options: LocalOptions): Promise<boolean>;
}

function recognition(): RecognitionConstructor | undefined {
	const scope = window as {
		SpeechRecognition?: RecognitionConstructor;
		webkitSpeechRecognition?: RecognitionConstructor;
	};
	return scope.SpeechRecognition ?? scope.webkitSpeechRecognition;
}

const speechSupported = () => !!recognition();

const localOptions = (language: string): LocalOptions => ({
	langs: [language],
	processLocally: true
});

async function localModel(language: string): Promise<SpeechModel> {
	const Constructor = recognition();
	if (!Constructor?.available) return 'none';
	// Some browsers never answer; dictation must not wait for them.
	const silence = new Promise<Availability>((resolve) =>
		setTimeout(() => resolve('unavailable'), 1500)
	);
	try {
		const availability = await Promise.race([
			Constructor.available(localOptions(language)),
			silence
		]);
		if (availability === 'available') return 'ready';
		return availability !== 'unavailable' && Constructor.install ? 'downloadable' : 'none';
	} catch (error) {
		console.warn('Cannot tell whether speech can be recognized on the device', error);
		return 'none';
	}
}

const installLocalModel = (language: string) => recognition()!.install!(localOptions(language));

/**
 * Browsers on Android leave recognizing to a service of the phone, an app with permissions of its
 * own. When that one may not use the microphone, the error is the same as for a refused page.
 */
async function whoIsRefused(): Promise<string> {
	try {
		const { state } = await navigator.permissions.query({ name: 'microphone' });
		if (state === 'granted') return 'service-blocked';
	} catch (error) {
		console.warn('Cannot tell whether the microphone is allowed', error);
	}
	return 'microphone-blocked';
}

function startDictation({
	language,
	local,
	ontext,
	oninterim,
	onphase,
	onerror,
	onend
}: DictationOptions): () => void {
	const Constructor = recognition()!;
	const session = new Constructor();
	session.continuous = true;
	session.interimResults = true;
	session.lang = language;
	if (local) session.processLocally = true;
	session.onaudiostart = () => onphase('listening');
	session.onspeechstart = () => onphase('hearing');
	session.onspeechend = () => onphase('listening');
	session.onresult = (event) => {
		let interim = '';
		for (let i = event.resultIndex; i < event.results.length; i++) {
			const result = event.results[i];
			const text = result[0].transcript.trim();
			if (result.isFinal === false) interim += ` ${text}`;
			else if (text) ontext(text);
		}
		oninterim(interim.trim());
	};
	let explained: Promise<void> | undefined;
	session.onerror = ({ error }) => {
		if (error === 'not-allowed' && onAndroid()) explained = whoIsRefused().then(onerror);
		else if (error !== 'aborted' && error !== 'no-speech') onerror(error);
	};
	session.onend = () => {
		if (explained) void explained.then(onend);
		else onend();
	};
	session.start();
	return () => session.stop();
}

export const webSpeech: Speech = {
	supported: speechSupported,
	localModel,
	installLocalModel,
	start: startDictation
};
