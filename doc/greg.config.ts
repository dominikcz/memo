import type { GregConfig } from '@dominikcz/greg'

export default {
    // The build of the app sets the address under which it puts the documentation.
    base: process.env.DOCS_BASE || '/',
    outDir: 'dist',
    srcDir: 'docs',
    docsBase: '',
    mainTitle: 'Memo Documentation',
    useDynamicPageTitle: true,
    sidebar: 'auto',
    outline: [2, 3],
    // Texts of the interface come with Greg, in the language given by `lang`.
    locales: {
        '/': {
            lang: 'en-US',
            label: 'English',
            title: 'Memo Documentation',
            themeConfig: {
                nav: [
                    { text: 'Guide', link: '/guide' },
                    { text: 'Reference', link: '/reference' },
                    { text: 'Troubleshooting', link: '/troubleshooting' },
                ],
            },
        },
        '/pl/': {
            lang: 'pl-PL',
            label: 'Polski',
            title: 'Dokumentacja Memo',
            themeConfig: {
                outline: { level: [2, 3], label: 'Na tej stronie' },
                nav: [
                    { text: 'Przewodnik', link: '/pl/guide' },
                    { text: 'Informacje', link: '/pl/reference' },
                    { text: 'Rozwiązywanie problemów', link: '/pl/troubleshooting' },
                ],
            },
        },
    },
    socialLinks: [
        {
            icon: 'github',
            link: 'https://github.com/dominikcz/memo',
            ariaLabel: 'Memo on GitHub',
        },
    ],
    search: {
        provider: 'local',
        fuzzy: {
            threshold: 0.35,
            minMatchCharLength: 2,
        },
    },
    shiki: {
        extraLangs: ['python', 'sql', 'csharp', 'pascal'],
    },
    // versioning: {
    //     strategy: 'branches',
    //     default: 'latest',
    //     aliases: { latest: '1.0' },
    //     branches: [
    //         { version: '1.0', branch: 'main', title: '1.0' },
    //     ],
    // },
} satisfies GregConfig
