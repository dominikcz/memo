/** Platform interfaces. Web implements them now; Capacitor and Tauri later. */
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
	/** Number of attachments that had to stay behind, because only text could be passed on. */
	unsent: number;
}

/** Sending notes out of the app as Markdown. */
export interface NoteTransfer {
	share(notes: readonly Note[]): Promise<ShareOutcome>;
	/** Saves the notes as files; reports the attachments that could not be read. */
	export(notes: readonly Note[]): Promise<{ missing: string[] }>;
	/** Saves one file with all of the notes and the settings; reports the same. */
	backUp(notes: readonly Note[], settingsJson: string): Promise<{ missing: string[] }>;
}

/** Local notifications - next stage, only the contract for now. */
export interface NotificationScheduler {
	schedule(noteId: string, at: string, title: string): Promise<void>;
	cancel(noteId: string): Promise<void>;
}
