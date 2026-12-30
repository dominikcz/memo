/** Dictation with the speech recognition built into the browser. */
interface Recognition {
	continuous: boolean;
	interimResults: boolean;
	lang: string;
	onresult:
		| ((event: {
				resultIndex: number;
				results: ArrayLike<ArrayLike<{ transcript: string }>>;
		  }) => void)
		| null;
	onerror: ((event: { error: string }) => void) | null;
	onend: (() => void) | null;
	start(): void;
	stop(): void;
}

type RecognitionConstructor = new () => Recognition;

function recognition(): RecognitionConstructor | undefined {
	const scope = window as {
		SpeechRecognition?: RecognitionConstructor;
		webkitSpeechRecognition?: RecognitionConstructor;
	};
	return scope.SpeechRecognition ?? scope.webkitSpeechRecognition;
}

export const speechSupported = () => !!recognition();

/** Reports recognized phrases until the returned function is called or the browser stops. */
export function startDictation(handlers: {
	ontext: (text: string) => void;
	onerror: (reason: string) => void;
	onend: () => void;
}): () => void {
	const Constructor = recognition()!;
	const session = new Constructor();
	session.continuous = true;
	session.interimResults = false;
	session.lang = navigator.language;
	session.onresult = (event) => {
		for (let i = event.resultIndex; i < event.results.length; i++) {
			const text = event.results[i][0].transcript.trim();
			if (text) handlers.ontext(text);
		}
	};
	session.onerror = ({ error }) => {
		if (error !== 'aborted' && error !== 'no-speech') handlers.onerror(error);
	};
	session.onend = handlers.onend;
	session.start();
	return () => session.stop();
}
