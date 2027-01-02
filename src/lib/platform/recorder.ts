/** Recording sound and video and taking photos with the devices of the browser. */
import { fileFromDataUrl } from '../domain/files.ts';
import { formatDoneAt } from '../domain/reminder.ts';
import { m } from '../paraglide/messages.js';
import { onAndroid } from './browser.ts';
import type { Capture, CaptureMode, Facing, Recording } from './types.ts';

const captureSupported = () =>
	!!navigator.mediaDevices?.getUserMedia && typeof MediaRecorder !== 'undefined';

function openStream(mode: CaptureMode, facing: Facing): Promise<MediaStream> {
	const video = { facingMode: facing, width: { ideal: mode === 'photo' ? 1920 : 1280 } };
	if (mode === 'video') return openWithSound(video);
	return navigator.mediaDevices.getUserMedia(mode === 'audio' ? { audio: true } : { video });
}

/**
 * Firefox for Android refuses the camera and the microphone together, without asking, once it
 * remembers that the microphone is allowed. Asked for the camera alone, it asks.
 */
async function openWithSound(video: MediaTrackConstraints): Promise<MediaStream> {
	const devices = navigator.mediaDevices;
	try {
		return await devices.getUserMedia({ audio: true, video });
	} catch (error) {
		if (!(error instanceof DOMException) || error.name !== 'NotAllowedError') throw error;
	}
	const camera = await devices.getUserMedia({ video });
	try {
		const sound = await devices.getUserMedia({ audio: true });
		return new MediaStream([...camera.getTracks(), ...sound.getTracks()]);
	} catch (error) {
		closeStream(camera);
		throw error;
	}
}

const closeStream = (stream: MediaStream) => stream.getTracks().forEach((track) => track.stop());

const cameraCount = async () =>
	(await navigator.mediaDevices.enumerateDevices()).filter((d) => d.kind === 'videoinput').length;

function captureError(error: unknown, mode: CaptureMode): string {
	const device = mode === 'audio' ? 'microphone' : 'camera';
	const name = error instanceof DOMException ? error.name : '';
	if (name === 'NotAllowedError') {
		// There the browser itself may lack the permission, and then it refuses without asking.
		return onAndroid()
			? m[`recorder.${device}_blocked_phone`]()
			: m[`recorder.${device}_blocked`]();
	}
	if (name === 'NotFoundError' || name === 'OverconstrainedError') {
		return m[`recorder.${device}_missing`]();
	}
	if (name === 'NotReadableError') return m[`recorder.${device}_busy`]();
	const reason = error instanceof Error ? error.message : String(error);
	return m[`recorder.${device}_failed`]({ reason });
}

function watchLevel(stream: MediaStream, onlevel: (level: number) => void): () => void {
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

const isRecording = () => active > 0;

function startRecording(stream: MediaStream, mode: 'audio' | 'video'): Recording {
	const format = FORMATS[mode].find(([type]) => MediaRecorder.isTypeSupported(type));
	const recorder = new MediaRecorder(stream, format && { mimeType: format[0] });
	const chunks: Blob[] = [];
	const file = new Promise<File>((resolve, reject) => {
		recorder.ondataavailable = (event) => chunks.push(event.data);
		recorder.onerror = () => reject(new Error(m['recorder.failed']()));
		recorder.onstop = () => {
			const [type, extension] = format ?? [`${mode}/webm`, mode === 'audio' ? 'weba' : 'webm'];
			const name = fileName(m['recorder.recording_file'](), extension);
			const recording = new File(chunks, name, { type });
			if (recording.size) resolve(recording);
			else reject(new Error(m['recorder.nothing_recorded']()));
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

function takePhoto(video: HTMLVideoElement): Promise<File> {
	const canvas = document.createElement('canvas');
	canvas.width = video.videoWidth;
	canvas.height = video.videoHeight;
	canvas.getContext('2d')!.drawImage(video, 0, 0);
	const name = fileName(m['recorder.photo_file'](), 'jpg');
	const photo = fileFromDataUrl(canvas.toDataURL('image/jpeg', 0.9), name);
	// A canvas with no picture on it gives an empty address.
	return photo.size
		? Promise.resolve(photo)
		: Promise.reject(new Error(m['recorder.no_picture']()));
}

export const webCapture: Capture = {
	supported: captureSupported,
	open: openStream,
	close: closeStream,
	cameraCount,
	describeError: captureError,
	watchLevel,
	record: startRecording,
	takePhoto,
	isRecording
};
