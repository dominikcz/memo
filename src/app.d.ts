// See https://svelte.dev/docs/kit/types#app.d.ts
// for information about these interfaces
declare global {
	/** `v{version}`, in a build followed by `@{commit}`; defined in `vite.config.ts`. */
	const __APP_VERSION__: string;

	namespace App {
		// interface Error {}
		// interface Locals {}
		// interface PageData {}
		interface PageState {
			/** The history entry on top of the main screen while notes are being selected. */
			selecting?: boolean;
		}
		// interface Platform {}
	}

	// The File System Access API is not part of the DOM types yet.
	interface Window {
		showOpenFilePicker?: (options?: {
			multiple?: boolean;
			types?: { description?: string; accept: Record<string, string[]> }[];
		}) => Promise<FileSystemFileHandle[]>;
	}

	interface FileSystemHandle {
		queryPermission?: (descriptor?: { mode: 'read' }) => Promise<PermissionState>;
		requestPermission?: (descriptor?: { mode: 'read' }) => Promise<PermissionState>;
	}
}

export {};
