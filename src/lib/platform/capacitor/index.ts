/** The implementation of the platform services for the Android app, made with Capacitor. */
import { App } from '@capacitor/app';
import { SystemBars, SystemBarsStyle } from '@capacitor/core';
import { SplashScreen } from '@capacitor/splash-screen';
import { m } from '../../paraglide/messages.js';
import { openFileDialog, pickWithInput } from '../file-input.ts';
import { webCapture } from '../recorder.ts';
import type { Capture, ColorScheme, Platform } from '../types.ts';
import { clearOutgoing } from './files.ts';
import { nativeNotifications } from './notifications.ts';
import { nativeSpeech } from './speech.ts';
import { nativeAttachments, nativeMedia, nativeNoteStore, nativeSettings } from './stores.ts';
import { nativeTransfer } from './transfer.ts';

const STYLES: Record<ColorScheme, SystemBarsStyle> = {
	system: SystemBarsStyle.Default,
	light: SystemBarsStyle.Light,
	dark: SystemBarsStyle.Dark
};

/** The web view records like a browser, but a refusal is taken back in the settings of the phone. */
const capture: Capture = {
	...webCapture,
	describeError(error, mode) {
		const blocked = error instanceof DOMException && error.name === 'NotAllowedError';
		if (!blocked) return webCapture.describeError(error, mode);
		return mode === 'audio' ? m['phone.microphone_blocked']() : m['phone.camera_blocked']();
	}
};

/** “Back” goes through the history of the app, and from the main screen to the one of the phone. */
function handleBack() {
	void App.addListener('backButton', ({ canGoBack }) => {
		if (canGoBack) history.back();
		else void App.minimizeApp();
	});
}

/** `onchange` is called when notes were written, so that their reminders can be planned. */
export async function createCapacitorPlatform(onchange: () => void): Promise<Platform> {
	const [notifications, speech] = await Promise.all([nativeNotifications(), nativeSpeech()]);
	handleBack();
	void clearOutgoing();
	return {
		notes: nativeNoteStore(onchange),
		attachments: nativeAttachments,
		files: { pick: pickWithInput, pickAny: () => openFileDialog({ multiple: true }) },
		media: nativeMedia,
		settings: nativeSettings,
		transfer: nativeTransfer,
		speech,
		capture,
		protection: {
			persisted: () => Promise.resolve(true),
			persist: () => Promise.resolve(true)
		},
		// The app store takes care of them.
		updates: { watch: () => () => {} },
		notifications,
		windows: { whenAlone: (task) => task() },
		texts: {
			privacy: m['phone.privacy'],
			dictationConsent: m['phone.dictation_consent'],
			dictationUnsupported: m['phone.dictation_unsupported'],
			dictationUnreachable: m['phone.dictation_unreachable'],
			aboutNotifications: m['phone.about_notifications'],
			notificationsBlocked: m['phone.notifications_blocked'],
			remindersBlocked: m['phone.reminders_blocked'],
			dataProtected: m['phone.data_protected'],
			saved: (names) =>
				names.length === 1
					? m['phone.file_saved']({ file: names[0] })
					: m['phone.files_saved']({ count: names.length })
		},
		colorSystemBars(scheme) {
			void SystemBars.setStyle({ style: STYLES[scheme] });
		},
		// Until then it covers the web view, which starts white also in the dark.
		shown: () => void SplashScreen.hide(),
		documentation: 'https://github.com/dominikcz/memo/blob/main/doc/docs/'
	};
}
