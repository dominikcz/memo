/** Recording sound and video and taking photos with the devices of the browser. */
import { formatDoneAt } from '../domain/reminder.ts';

export type CaptureMode = 'audio' | 'video' | 'photo';

/** Which camera of a phone: the one facing away from the user, or towards them. */
export type Facing = 'environment' | 'user';

export const captureSupported = () =>
	!!navigator.mediaDevices?.getUserMedia && typeof MediaRecorder !== 'undefined';

export function openStream(mode: CaptureMode, facing: Facing): Promise<MediaStream> {
	const video = { facingMode: facing, width: { ideal: mode === 'photo' ? 1920 : 1280 } };
	return navigator.mediaDevices.getUserMedia({
		audio: mode !== 'photo',
		video: mode === 'audio' ? false : video
	});
}

export const closeStream = (stream: MediaStream) =>
	stream.getTracks().forEach((track) => track.stop());

export const cameraCount = async () =>
	(await navigator.mediaDevices.enumerateDevices()).filter((d) => d.kind === 'videoinput').length;

export function captureError(error: unknown, mode: CaptureMode): string {
	const device = mode === 'audio' ? 'microphone' : 'camera';
	const name = error instanceof DOMException ? error.name : '';
	if (name === 'NotAllowedError') {
		return `Access to the ${device} was denied. Allow it in the settings of the browser.`;
	}
	if (name === 'NotFoundError' || name === 'OverconstrainedError') return `No ${device} found.`;
	if (name === 'NotReadableError') return `The ${device} is being used by another application.`;
	return `Cannot use the ${device}: ${error instanceof Error ? error.message : String(error)}`;
}

/** Reports the loudness of the microphone, from 0 to 1, until the returned function is called. */
export function watchLevel(stream: MediaStream, onlevel: (level: number) => void): () => void {
	const context = new AudioContext();
	const analyser = context.createAnalyser();
	analyser.fftSize = 512;
	context.createMediaStreamSource(stream).connect(analyser);
	void context.resume();
	const samples = new Uint8Array(analyser.fftSize);
	let frame = 0;
	const read = () => {
		analyser.getByteTimeDomainData(samples);
		let sum = 0;
		for (const sample of samples) sum += ((sample - 128) / 128) ** 2;
		// Speech is quiet compared with full scale, so it is stretched to fill the meter.
		onlevel(Math.min(1, Math.sqrt(sum / samples.length) * 4));
		frame = requestAnimationFrame(read);
	};
	read();
	return () => {
		cancelAnimationFrame(frame);
		void context.close();
	};
}

const FORMATS = {
	audio: [
		['audio/webm', 'weba'],
		['audio/ogg', 'ogg'],
		['audio/mp4', 'm4a']
	],
	video: [
		['video/webm', 'webm'],
		['video/mp4', 'mp4']
	]
} as const;

const fileName = (kind: string, extension: string) =>
	`${kind} ${formatDoneAt(new Date()).slice(0, 19).replaceAll(':', '.')}.${extension}`;

let active = 0;

/** While something is being recorded, leaving the screen would lose it. */
export const isRecording = () => active > 0;

/**
 * Records the stream. `file` resolves once recording ends, by `stop` or because the device
 * was disconnected.
 */
export function startRecording(stream: MediaStream, mode: 'audio' | 'video') {
	const format = FORMATS[mode].find(([type]) => MediaRecorder.isTypeSupported(type));
	const recorder = new MediaRecorder(stream, format && { mimeType: format[0] });
	const chunks: Blob[] = [];
	const file = new Promise<File>((resolve, reject) => {
		recorder.ondataavailable = (event) => chunks.push(event.data);
		recorder.onerror = () => reject(new Error('Recording failed'));
		recorder.onstop = () => {
			const [type, extension] = format ?? [`${mode}/webm`, mode === 'audio' ? 'weba' : 'webm'];
			const name = fileName('Recording', extension);
			const recording = new File(chunks, name, { type });
			if (recording.size) resolve(recording);
			else reject(new Error('Nothing was recorded'));
		};
	}).finally(() => active--);
	// In pieces, so that what was recorded survives a disconnected device.
	recorder.start(1000);
	active++;
	return {
		file,
		stop: () => {
			if (recorder.state !== 'inactive') recorder.stop();
		}
	};
}

/** The picture the preview shows at this moment. */
export function takePhoto(video: HTMLVideoElement): Promise<File> {
	const canvas = document.createElement('canvas');
	canvas.width = video.videoWidth;
	canvas.height = video.videoHeight;
	canvas.getContext('2d')!.drawImage(video, 0, 0);
	return new Promise((resolve, reject) =>
		canvas.toBlob(
			(blob) =>
				blob
					? resolve(new File([blob], fileName('Photo', 'jpg'), { type: 'image/jpeg' }))
					: reject(new Error('The camera gave no picture yet')),
			'image/jpeg',
			0.9
		)
	);
}
