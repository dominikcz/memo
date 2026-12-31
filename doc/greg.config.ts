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
    nav: [
        { text: 'Guide', link: '/guide' },
        { text: 'Reference', link: '/reference' },
        { text: 'Troubleshooting', link: '/troubleshooting' },
    ],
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
