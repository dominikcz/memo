/** Dictation with the speech recognition built into the browser. */
type Availability = 'unavailable' | 'downloadable' | 'downloading' | 'available';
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

/** `starting` until the microphone is open, `hearing` while someone speaks. */
export type SpeechPhase = 'starting' | 'listening' | 'hearing';

/** Whether speech in the language of the browser can be recognized without any service. */
export type SpeechModel = 'ready' | 'downloadable' | 'none';

function recognition(): RecognitionConstructor | undefined {
	const scope = window as {
		SpeechRecognition?: RecognitionConstructor;
		webkitSpeechRecognition?: RecognitionConstructor;
	};
	return scope.SpeechRecognition ?? scope.webkitSpeechRecognition;
}

export const speechSupported = () => !!recognition();

const localOptions = (): LocalOptions => ({ langs: [navigator.language], processLocally: true });

export async function localModel(): Promise<SpeechModel> {
	const Constructor = recognition();
	if (!Constructor?.available) return 'none';
	// Some browsers never answer; dictation must not wait for them.
	const silence = new Promise<Availability>((resolve) =>
		setTimeout(() => resolve('unavailable'), 1500)
	);
	try {
		const availability = await Promise.race([Constructor.available(localOptions()), silence]);
		if (availability === 'available') return 'ready';
		return availability !== 'unavailable' && Constructor.install ? 'downloadable' : 'none';
	} catch (error) {
		console.warn('Cannot tell whether speech can be recognized on the device', error);
		return 'none';
	}
}

/** Downloads the model; has to be called from a click. */
export const installLocalModel = () => recognition()!.install!(localOptions());

/** Reports recognized phrases until the returned function is called or the browser stops. */
export function startDictation({
	local,
	ontext,
	oninterim,
	onphase,
	onerror,
	onend
}: {
	/** Recognize on the device; only when its model is `ready`. */
	local: boolean;
	ontext: (text: string) => void;
	/** What is being heard, before it is settled. */
	oninterim: (text: string) => void;
	onphase: (phase: SpeechPhase) => void;
	onerror: (reason: string) => void;
	onend: () => void;
}): () => void {
	const Constructor = recognition()!;
	const session = new Constructor();
	session.continuous = true;
	session.interimResults = true;
	session.lang = navigator.language;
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
	session.onerror = ({ error }) => {
		if (error !== 'aborted' && error !== 'no-speech') onerror(error);
	};
	session.onend = onend;
	session.start();
	return () => session.stop();
}
