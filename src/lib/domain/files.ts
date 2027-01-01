/** What the name of a file says about its contents. */
const MIME_TYPES: Record<string, string> = {
	png: 'image/png',
	jpg: 'image/jpeg',
	jpeg: 'image/jpeg',
	gif: 'image/gif',
	webp: 'image/webp',
	avif: 'image/avif',
	svg: 'image/svg+xml',
	mp3: 'audio/mpeg',
	wav: 'audio/wav',
	ogg: 'audio/ogg',
	oga: 'audio/ogg',
	m4a: 'audio/mp4',
	weba: 'audio/webm',
	flac: 'audio/flac',
	opus: 'audio/ogg',
	aac: 'audio/aac',
	mp4: 'video/mp4',
	webm: 'video/webm',
	ogv: 'video/ogg',
	mov: 'video/quicktime'
};

export const extensionOf = (name: string) => /\.([^./\\]+)$/.exec(name)?.[1].toLowerCase() ?? '';

/** Empty for a name that does not tell. */
export const mimeFromName = (name: string) => MIME_TYPES[extensionOf(name)] ?? '';

export const isMediaType = (type: string) => /^(?:image|audio|video)\//.test(type);
