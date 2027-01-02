/** The implementation of the platform services for browsers. */
import { BASE_PATH, DOCS_DIR } from '../../../base-path.js';
import { m } from '../paraglide/messages.js';
import { attachmentStore } from '../storage/attachments.ts';
import { noteStore } from '../storage/notes.ts';
import { asksForUnknown, checkChosen, openFileDialog, pickWithInput } from './file-input.ts';
import { webNotifications } from './notifications.ts';
import { webCapture } from './recorder.ts';
import { webSpeech } from './speech.ts';
import { webTransfer } from './transfer.ts';
import type {
	AppWindows,
	AttachmentRecord,
	ColorScheme,
	DataProtection,
	FilePicker,
	MediaKind,
	MediaResolver,
	MediaState,
	Platform,
	SettingsStore
} from './types.ts';
import { webUpdates } from './updates.ts';

const ACCEPT: Record<MediaKind, { description: () => string; extensions: string[] }> = {
	image: {
		description: m['media.images'],
		extensions: ['.png', '.jpg', '.jpeg', '.gif', '.webp', '.avif', '.svg']
	},
	audio: {
		description: m['media.audio'],
		extensions: ['.mp3', '.wav', '.ogg', '.m4a', '.weba', '.webm']
	},
	video: { description: m['media.video'], extensions: ['.mp4', '.webm', '.ogv', '.mov'] }
};

let handlesBlocked = false;

/**
 * Electron (e.g. the browser built into VS Code) shows the File System Access API dialog
 * but refuses to read the chosen file, so there we save copies right away.
 */
const canUseHandles = () =>
	!!window.showOpenFilePicker && !handlesBlocked && !/\bElectron\//.test(navigator.userAgent);

const filePicker: FilePicker = {
	pickAny: () => openFileDialog({ multiple: true }),
	async pick(kind) {
		if (!canUseHandles()) return pickWithInput(kind);
		try {
			const [handle] = await window.showOpenFilePicker!({
				types: [
					{
						description: ACCEPT[kind].description(),
						accept: {
							[`${kind}/*`]: ACCEPT[kind].extensions,
							...(asksForUnknown(kind) ? { 'application/octet-stream': ['.weba'] } : {})
						}
					}
				]
			});
			return { file: checkChosen(kind, await handle.getFile()), handle };
		} catch (error) {
			if (!(error instanceof DOMException)) throw error;
			if (error.name === 'AbortError') return null;
			if (error.name !== 'NotAllowedError') throw error;
			// A second dialog cannot be opened without another click from the user.
			handlesBlocked = true;
			throw new Error(m['media.select_again'](), { cause: error });
		}
	}
};

const urls = new Map<string, { url: string; version: number }>();

function objectUrl(id: string, blob: Blob, version: number) {
	const cached = urls.get(id);
	if (cached?.version === version) return cached.url;
	if (cached) URL.revokeObjectURL(cached.url);
	const url = URL.createObjectURL(blob);
	urls.set(id, { url, version });
	return url;
}

async function resolveRecord(record: AttachmentRecord): Promise<MediaState> {
	const ready = (blob: Blob, version: number): MediaState => ({
		status: 'ready',
		url: objectUrl(record.id, blob, version),
		mimeType: record.mimeType,
		name: record.name
	});
	if (record.source === 'copy') return ready(record.blob, 0);

	const { handle } = record;
	const permission = (await handle.queryPermission?.({ mode: 'read' })) ?? 'granted';
	if (permission !== 'granted') {
		return {
			status: 'permission',
			name: record.name,
			request: async () => {
				await handle.requestPermission?.({ mode: 'read' });
				return resolveRecord(record);
			}
		};
	}
	try {
		const file = await handle.getFile();
		return ready(file, file.lastModified);
	} catch (error) {
		if (!(error instanceof DOMException)) throw error;
		return {
			status: 'error',
			message: m['media.unreadable']({ name: record.name })
		};
	}
}

const mediaResolver: MediaResolver = {
	async resolve(id) {
		const record = await attachmentStore.get(id);
		return record ? resolveRecord(record) : { status: 'error', message: m['media.missing']() };
	},
	async read(id) {
		const record = await attachmentStore.get(id);
		if (!record) throw new Error('not on this device');
		const { name, mimeType: type } = record;
		if (record.source === 'copy') return new File([record.blob], name, { type });
		const { handle } = record;
		const access = (await handle.queryPermission?.({ mode: 'read' })) ?? 'granted';
		if (access !== 'granted') await handle.requestPermission?.({ mode: 'read' });
		return new File([await handle.getFile()], name, { type });
	},
	size: async (id) => (await attachmentStore.get(id))?.size ?? 0,
	release(id) {
		const cached = urls.get(id);
		if (cached) URL.revokeObjectURL(cached.url);
		urls.delete(id);
	}
};

// `navigator.storage` is missing on insecure addresses and in old browsers.
const protection: DataProtection = {
	persisted: async () => (await navigator.storage?.persisted?.()) ?? null,
	persist: async () => (await navigator.storage?.persist?.()) ?? false
};

/** The script in `app.html` reads the same key, so that the theme applies before the app starts. */
// Prefixed like the database: other apps on the same origin may keep their own `memo:settings`.
const SETTINGS_KEY = 'dominikcz/memo:settings';

const parseStored = (json: string | null): unknown => (json === null ? null : JSON.parse(json));

/* eslint-disable @typescript-eslint/require-await -- other platforms have to wait for these */
const settingsStore: SettingsStore = {
	load: async () => parseStored(localStorage.getItem(SETTINGS_KEY)),
	save: async (settings) => localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings)),
	watch(onchange) {
		// Only the other windows get this event. Without a value the data of the site was cleared.
		addEventListener('storage', ({ key, newValue }) => {
			if (key === SETTINGS_KEY && newValue !== null) onchange(parseStored(newValue));
		});
	}
};
/* eslint-enable @typescript-eslint/require-await */

const OPEN_LOCK = 'dominikcz/memo:open';

const appWindows: AppWindows = {
	async whenAlone(task) {
		if (!navigator.locks) return;
		const done = navigator.locks.request(OPEN_LOCK, { ifAvailable: true }, async (lock) => {
			if (lock) await task();
		});
		// Every window shares the lock for as long as it is open, so then no other gets it alone.
		void navigator.locks.request(OPEN_LOCK, { mode: 'shared' }, () => new Promise(() => {}));
		await done;
	}
};

/** The background of the two color schemes, as in `app.css` and `app.html`. */
const BACKGROUND = { light: '#f5f5f2', dark: '#131316' };

/** The bars of the system take the color of the page, also when the scheme is forced. */
function colorSystemBars(scheme: ColorScheme) {
	for (const meta of document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]')) {
		const own = meta.media.includes('dark') ? 'dark' : 'light';
		meta.content = BACKGROUND[scheme === 'system' ? own : scheme];
	}
}

export const webPlatform: Platform = {
	notes: noteStore,
	attachments: attachmentStore,
	files: filePicker,
	media: mediaResolver,
	settings: settingsStore,
	transfer: webTransfer,
	speech: webSpeech,
	capture: webCapture,
	protection,
	updates: webUpdates,
	notifications: webNotifications,
	windows: appWindows,
	texts: {
		privacy: m['settings.privacy'],
		dictationConsent: m['dictation.ask_text'],
		dictationUnsupported: m['dictation.unsupported'],
		dictationUnreachable: m['dictation.network'],
		aboutNotifications: m['settings.notifications.text'],
		notificationsBlocked: m['settings.notifications.blocked'],
		remindersBlocked: m['reminders.blocked'],
		dataProtected: m['settings.backup.persisted'],
		saved: (names) =>
			names.length === 1
				? m['share.file_saved']({ file: names[0] })
				: m['share.files_saved']({ count: names.length })
	},
	colorSystemBars,
	shown() {},
	documentation: `${BASE_PATH}/${DOCS_DIR}/`
};
