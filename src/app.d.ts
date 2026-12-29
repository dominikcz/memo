// See https://svelte.dev/docs/kit/types#app.d.ts
// for information about these interfaces
declare global {
	namespace App {
		// interface Error {}
		// interface Locals {}
		// interface PageData {}
		// interface PageState {}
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
