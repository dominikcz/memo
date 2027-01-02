/**
 * Platform interfaces. Browsers and Capacitor (Android) implement them, Tauri will later. The app
 * gets an implementation from `registry.ts` and never imports one.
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
	put(record: AttachmentRecord, onprogress?: Progressed): Promise<void>;
	get(id: string): Promise<AttachmentRecord | null>;
	delete(id: string): Promise<void>;
	ids(): Promise<string[]>;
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
	/** Any number of files of any kind, to be read once; none when the dialog was closed. */
	pickAny(): Promise<File[]>;
}

export type MediaState =
	| { status: 'ready'; url: string; mimeType: string; name: string }
	| { status: 'permission'; name: string; request: () => Promise<MediaState> }
	| { status: 'error'; message: string };

export interface MediaResolver {
	resolve(id: string): Promise<MediaState>;
	/** The file itself; may ask for access to it and fails when it cannot be read. */
	read(id: string): Promise<File>;
	/** In bytes, without reading the file; 0 when it is not here. */
	size(id: string): Promise<number>;
	release(id: string): void;
}

export interface SharedContent {
	title: string;
	text: string;
	files: File[];
}

export interface ShareOutcome {
	/** `copied` where there is no share sheet: the text is on the clipboard instead. */
	result: 'shared' | 'copied' | 'cancelled';
	/** Files that had to stay behind, because only text could be passed on. */
	unsent: File[];
}

/** Told how much of a piece of work is done, from 0 to 1. */
export type Progressed = (done: number) => void;

/** Passing content out of the app; what goes into it is decided in `storage/outgoing.ts`. */
export interface Transfer {
	/** `onprogress` tells about getting files ready, which ends before the share sheet opens. */
	share(content: SharedContent, onprogress?: Progressed): Promise<ShareOutcome>;
	/** Whether `share` takes files of every kind, not only pictures, text and the like. */
	sharesAnyFile(): boolean;
	/** Puts formatted text on the clipboard, with plain text for places that take no other. */
	copy(content: { html: string; text: string }): Promise<void>;
	/**
	 * Saves files to the device and gives the names they got, which the platform may change where
	 * a name is taken.
	 */
	save(files: readonly File[], onprogress?: Progressed): Promise<string[]>;
	/**
	 * How long writing a file out takes, compared with reading it; 0 where it is done at once.
	 * For telling how long a piece of work will take.
	 */
	writingCost: number;
	/** Opens the print dialog of the system with a drawing; nobody tells what became of it. */
	print(drawing: { name: string; svg: string }): Promise<void>;
}

/** `starting` until the microphone is open, `hearing` while someone speaks. */
export type SpeechPhase = 'starting' | 'listening' | 'hearing';

/** Whether speech in a language can be recognized without any service. */
export type SpeechModel = 'ready' | 'downloadable' | 'none';

export interface DictationOptions {
	/** What is going to be spoken, such as `pl-PL`. */
	language: string;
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
	localModel(language: string): Promise<SpeechModel>;
	/** Downloads the model; has to be called from a click. */
	installLocalModel(language: string): Promise<boolean>;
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
	/** Whether they are planned ahead and come also while the app is not running. */
	readonly ahead: boolean;
	supported(): boolean;
	permission(): 'default' | 'granted' | 'denied';
	/**
	 * Asks for permission, so it has to be called from a click. What becomes due from then on is
	 * announced.
	 */
	enable(): Promise<boolean>;
	/**
	 * Takes all reminders, again and again, and shows those that became due since the last call, or
	 * plans those to come. None at all when the user does not want notifications.
	 */
	announce(reminders: readonly Reminder[]): Promise<void>;
	/** Calls `onopen` when the user taps a notification. Returns how to stop watching. */
	watchOpen(onopen: (noteId: string) => void): () => void;
}

/** Where the settings are kept. What is read back still has to be checked. */
export interface SettingsStore {
	/** `null` when nothing was stored yet. */
	load(): Promise<unknown>;
	save(settings: object): Promise<void>;
	/** Calls `onchange` with the settings another window of the app has stored. */
	watch(onchange: (settings: unknown) => void): void;
}

export interface AppWindows {
	/** Runs `task` unless the app is open in another window too. To be called once, at start. */
	whenAlone(task: () => Promise<void>): Promise<void>;
}

/** Texts about what works differently on each platform, or is set up in another place. */
export interface PlatformTexts {
	privacy: () => string;
	dictationConsent: () => string;
	dictationUnsupported: () => string;
	dictationUnreachable: () => string;
	aboutNotifications: () => string;
	/** In the settings, next to the box that turns them on. */
	notificationsBlocked: () => string;
	/** Elsewhere, after a due date was set. */
	remindersBlocked: () => string;
	dataProtected: () => string;
	/** That files were saved, with their names. */
	saved: (names: readonly string[]) => string;
}

export type ColorScheme = 'system' | 'light' | 'dark';

/** Everything of the platform the app is running on. */
export interface Platform {
	notes: NoteStore;
	attachments: AttachmentStore;
	files: FilePicker;
	media: MediaResolver;
	settings: SettingsStore;
	transfer: Transfer;
	speech: Speech;
	capture: Capture;
	protection: DataProtection;
	updates: AppUpdates;
	notifications: Notifications;
	windows: AppWindows;
	texts: PlatformTexts;
	/** Makes the bars of the system match the page. */
	colorSystemBars(scheme: ColorScheme): void;
	/** Called when the first screen is there. */
	shown(): void;
	/** The address of the documentation in English; the other languages are in folders below. */
	documentation: string;
}
