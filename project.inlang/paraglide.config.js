/** Options of the compiler of texts, for Vite and `npm run i18n` alike. */
export default {
	outdir: './src/lib/paraglide',
	// The settings of the app decide, see `overwriteGetLocale` in `state/settings.svelte.ts`.
	strategy: ['baseLocale'],
	outputStructure: 'locale-modules',
	emitTsDeclarations: true
};
