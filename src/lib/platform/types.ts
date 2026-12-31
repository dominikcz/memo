/**
 * Platform interfaces. Web implements them now; Capacitor and Tauri later. The app gets an
 * implementation from `registry.ts` and never imports one.
 */
import type { Note } from '../domain/note.ts';

export interface NoteStore {
	/** Returns the valid notes and descriptions of the records that could not be read. */
	list(): Promise<{ notes: Note[]; errors: string[] }>;
	get(id: string): Promise<Note | null>;
	save(note: Note): Promise<void>;
	delete(id: string): Promise<void>;
	/** Saves all of the notes, or none of them. */
	saveAll(notes: readonly Note[]): Promise<void>;
	/**
	 * Replaces each of the stored notes with what `change` returns, `null` deleting it; all of
	 * them or none. Returns the notes as they were.
	 */
	update(ids: readonly string[], change: (note: Note) => Note | null): Promise<Note[]>;
}

interface AttachmentMeta {
	id: string;
	name: string;
	mimeType: string;
	size: number;
	createdAt: number;
}

export type AttachmentRecord = AttachmentMeta &
	({ source: 'copy'; blob: Blob } | { source: 'handle'; handle: FileSystemFileHandle });

export interface AttachmentStore {
	put(record: AttachmentRecord): Promise<void>;
	get(id: string): Promise<AttachmentRecord | null>;
	delete(id: string): Promise<void>;
}

export type MediaKind = 'image' | 'audio' | 'video';

export interface PickedFile {
	file: File;
	/** Reference to the original, if the platform provides one. */
	handle: FileSystemFileHandle | null;
}

export interface FilePicker {
	/** `null` when the user closed the file dialog. */
	pick(kind: MediaKind): Promise<PickedFile | null>;
}

export type MediaState =
	| { status: 'ready'; url: string; mimeType: string; name: string }
	| { status: 'permission'; name: string; request: () => Promise<MediaState> }
	| { status: 'error'; message: string };

export interface MediaResolver {
	resolve(id: string): Promise<MediaState>;
	release(id: string): void;
}

export interface ShareOutcome {
	result: 'shared' | 'copied' | 'cancelled';
	/** Attachments that could not be read. */
	missing: string[];
	/** Attachments that had to stay behind, because only text could be passed on. */
	unsent: File[];
}

/** Sending notes out of the app as Markdown. */
export interface NoteTransfer {
	share(notes: readonly Note[]): Promise<ShareOutcome>;
	/** Copies the notes as formatted text, which only names the attachments. */
	copyFormatted(notes: readonly Note[]): Promise<ShareOutcome>;
	/** Saves files to the device, such as the attachments a message could not take. */
	saveFiles(files: readonly File[]): void;
	/** Saves the notes as files; reports the attachments that could not be read. */
	export(notes: readonly Note[]): Promise<{ missing: string[] }>;
	/** Saves one file with all of the notes and the settings; reports the same. */
	backUp(notes: readonly Note[], settingsJson: string): Promise<{ missing: string[] }>;
}

/** `starting` until the microphone is open, `hearing` while someone speaks. */
export type SpeechPhase = 'starting' | 'listening' | 'hearing';

/** Whether speech in the language of the user can be recognized without any service. */
export type SpeechModel = 'ready' | 'downloadable' | 'none';

export interface DictationOptions {
	/** Recognize on the device; only when its model is `ready`. */
	local: boolean;
	ontext: (text: string) => void;
	/** What is being heard, before it is settled. */
	oninterim: (text: string) => void;
	onphase: (phase: SpeechPhase) => void;
	onerror: (reason: string) => void;
	onend: () => void;
}

export interface Speech {
	supported(): boolean;
	localModel(): Promise<SpeechModel>;
	/** Downloads the model; has to be called from a click. */
	installLocalModel(): Promise<boolean>;
	/** Reports recognized phrases until the returned function is called or recognition ends. */
	start(options: DictationOptions): () => void;
}

export type CaptureMode = 'audio' | 'video' | 'photo';

/** Which camera of a phone: the one facing away from the user, or towards them. */
export type Facing = 'environment' | 'user';

export interface Recording {
	/** Resolves once recording ends, by `stop` or because the device was disconnected. */
	file: Promise<File>;
	stop(): void;
}

/** Recording sound and video and taking photos with the devices at hand. */
export interface Capture {
	supported(): boolean;
	open(mode: CaptureMode, facing: Facing): Promise<MediaStream>;
	close(stream: MediaStream): void;
	cameraCount(): Promise<number>;
	/** What to tell the user when the device cannot be used. */
	describeError(error: unknown, mode: CaptureMode): string;
	/** Reports the loudness of the microphone, from 0 to 1, until the returned function is called. */
	watchLevel(stream: MediaStream, onlevel: (level: number) => void): () => void;
	record(stream: MediaStream, mode: 'audio' | 'video'): Recording;
	/** The picture the preview shows at this moment. */
	takePhoto(video: HTMLVideoElement): Promise<File>;
	/** While something is being recorded, leaving the screen would lose it. */
	isRecording(): boolean;
}

/** Protection of the stored notes against being deleted to free space. */
export interface DataProtection {
	/** `null` where the platform cannot tell. */
	persisted(): Promise<boolean | null>;
	/** Asks for protection, which may put a question to the user; tells whether it was given. */
	persist(): Promise<boolean>;
}

export interface AppUpdates {
	/**
	 * Calls `onready` when a new version of the app can take over, with the function that
	 * switches to it. Returns how to stop watching.
	 */
	watch(onready: (apply: () => void) => void): () => void;
}

/** A note or a task that becomes due. */
export interface Reminder {
	/** Tells reminders apart, so that one is not shown twice. */
	key: string;
	noteId: string;
	/** When it is due, in milliseconds. */
	at: number;
	title: string;
	body: string;
}

/** Notifications of the system about what is due. */
export interface Notifications {
	supported(): boolean;
	permission(): 'default' | 'granted' | 'denied';
	/**
	 * Asks for permission, so it has to be called from a click. What becomes due from then on is
	 * announced.
	 */
	enable(): Promise<boolean>;
	/** Takes all reminders, again and again, and shows those that became due since the last call. */
	announce(reminders: readonly Reminder[]): Promise<void>;
	/** Calls `onopen` when the user taps a notification. Returns how to stop watching. */
	watchOpen(onopen: (noteId: string) => void): () => void;
}

/** Everything of the platform the app is running on. */
export interface Platform {
	notes: NoteStore;
	attachments: AttachmentStore;
	files: FilePicker;
	media: MediaResolver;
	transfer: NoteTransfer;
	speech: Speech;
	capture: Capture;
	protection: DataProtection;
	updates: AppUpdates;
	notifications: Notifications;
}
