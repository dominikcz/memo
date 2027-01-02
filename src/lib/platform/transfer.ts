/** Passing content out of the browser: the share sheet, the clipboard and downloads. */
import type { SharedContent, ShareOutcome, Transfer } from './types.ts';

function download(file: File) {
	const url = URL.createObjectURL(file);
	const link = document.createElement('a');
	link.href = url;
	link.download = file.name;
	document.body.append(link);
	link.click();
	link.remove();
	// The download starts asynchronously; revoking at once would cancel it in some browsers.
	setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

async function share({ title, text, files }: SharedContent): Promise<ShareOutcome> {
	if (!navigator.share) {
		await navigator.clipboard.writeText(text);
		return { result: 'copied', unsent: files };
	}
	const withFiles = files.length > 0 && !!navigator.canShare?.({ files });
	const unsent = withFiles ? [] : files;
	try {
		await navigator.share({ title, text, files: withFiles ? files : undefined });
	} catch (error) {
		if (error instanceof DOMException && error.name === 'AbortError') {
			return { result: 'cancelled', unsent };
		}
		throw error;
	}
	return { result: 'shared', unsent };
}

async function copy({ html, text }: { html: string; text: string }) {
	const part = (type: string, content: string) => [type, new Blob([content], { type })] as const;
	await navigator.clipboard.write([
		new ClipboardItem(Object.fromEntries([part('text/html', html), part('text/plain', text)]))
	]);
}

/**
 * Chromium shares only files of the kinds on its list, which it admits no sooner than when asked
 * to share one. It is also the only one with `userAgentData`.
 */
const sharesAnyFile = () =>
	!('userAgentData' in navigator) &&
	!!navigator.canShare?.({ files: [new File(['-'], 'backup.memo')] });

/** Prints the drawing alone: `app.css` leaves out the rest of the page while it is there. */
async function print({ svg }: { svg: string }) {
	document.querySelector('.print-sheet')?.remove();
	const src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
	const sheet = Object.assign(new Image(), { src, className: 'print-sheet' });
	await sheet.decode();
	document.body.append(sheet);
	// Some browsers say that they are done while they are still preparing the page.
	addEventListener('afterprint', () => setTimeout(() => sheet.remove(), 60_000), { once: true });
	window.print();
}

export const webTransfer: Transfer = {
	share,
	sharesAnyFile,
	copy,
	print,
	// The browser takes a download over at once.
	writingCost: 0,
	// eslint-disable-next-line @typescript-eslint/require-await
	save: async (files) => {
		files.forEach(download);
		// A browser may rename them, but tells nobody.
		return files.map((file) => file.name);
	}
};
