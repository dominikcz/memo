import type { GregConfig } from '@dominikcz/greg'

export default {
    base: '/',
    outDir: 'dist',
    srcDir: 'docs',
    docsBase: '',
    mainTitle: 'Memo Documentation',
    useDynamicPageTitle: true,
    sidebar: 'auto',
    outline: [2, 3],
    nav: [
        { text: 'Guide', link: '/guide' },
        { text: 'Reference', link: '/reference' },
        { text: 'Troubleshooting', link: '/troubleshooting' },
    ],
    socialLinks: [
        {
            // Drawn here, because Greg fetches icons given by name from another server.
            icon: {
                svg: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 .3a12 12 0 0 0-3.8 23.4c.6.1.8-.3.8-.6v-2c-3.3.7-4-1.6-4-1.6-.6-1.4-1.4-1.8-1.4-1.8-1-.7.1-.7.1-.7 1.2 0 1.9 1.2 1.9 1.2 1 1.8 2.8 1.3 3.5 1 0-.8.4-1.3.7-1.6-2.7-.3-5.5-1.3-5.5-6 0-1.2.5-2.3 1.3-3.1-.2-.4-.6-1.6 0-3.2 0 0 1-.3 3.4 1.2a11.5 11.5 0 0 1 6 0c2.3-1.5 3.3-1.2 3.3-1.2.6 1.6.2 2.8 0 3.2.9.8 1.3 1.9 1.3 3.2 0 4.6-2.8 5.6-5.5 5.9.5.4.9 1 .9 2.2v3.3c0 .3.1.7.8.6A12 12 0 0 0 12 .3"/></svg>',
            },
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
