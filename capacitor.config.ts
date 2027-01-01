import type { CapacitorConfig } from '@capacitor/cli';
import { APP_BUILD } from './base-path.js';

const config: CapacitorConfig = {
	appId: 'io.github.dominikcz.memo',
	appName: 'Memo',
	webDir: APP_BUILD,
	// Notes would end up in the log of the phone.
	loggingBehavior: 'none',
	plugins: {
		SystemBars: { initialViewportFitValueHint: 'cover' },
		// The app hides it once it is shown; the time is for when something goes wrong before.
		SplashScreen: { launchShowDuration: 3000, launchFadeOutDuration: 0 },
		LocalNotifications: { smallIcon: 'ic_notification', iconColor: '#2F52C4' }
	}
};

export default config;
