# Memo: technical documentation

What the app does is described in the [README](README.md).

Memo is a static PWA without a backend: Svelte 5 (runes), SvelteKit 3, TypeScript and Vite. The note editor is built on Tiptap, Markdown is processed with `mdast` and `micromark`, data is stored in IndexedDB (`idb`), ZIP files are made with `fflate` and the icons come from Lucide.

## Getting started

Requires Node.js with npm. The app runs in the `/memo/` subdirectory (set in [base-path.js](base-path.js)).

```sh
npm install
npm run dev            # http://localhost:5173/memo/
npm run build          # app and documentation in build/
npm run preview        # after a build: http://localhost:4173/memo/
```

## Build and hosting

`npm run build` puts the app into `build/` and the documentation from [doc](doc) into `build/doc/` ([build-docs.js](build-docs.js)), so both are deployed at once; the documentation is then at `/memo/doc/`. It installs the packages of the documentation by itself. For writing, `npm run dev` in `doc/` serves it alone.

On a host, the contents of `build/` must be available under `/memo/`. The app is not prerendered: the build has a single page, `200.html`, and no `index.html`. The server has to use `200.html` as the default document and answer with it every address that is no file. The build writes these rules for both common servers ([server-rules.ts](server-rules.ts)):

- Apache: `.htaccess`, needs `mod_rewrite` and `AllowOverride` with `FileInfo` and `Indexes` (or `All`),
- IIS: `web.config`, needs the [URL Rewrite](https://www.iis.net/downloads/microsoft/url-rewrite) module.

Other servers need the same rules by hand, for the app and again for the documentation in `doc/`. The service worker (offline support) works only in the build, over HTTPS or on `localhost`; it leaves the documentation to the server, so the documentation is not available offline. **Help** in the settings links to it; the link works only where both are deployed, not in `npm run dev` or `npm run preview`.

The end of the settings shows the version from `package.json`, in a build followed by the commit it was made from (`v0.9.3@1a2b3c4`).

## Quality

```sh
npm run check      # types and Svelte
npm run lint       # Prettier + ESLint
npm run test:unit  # Vitest
npm run test:e2e   # Playwright against a fresh static build
```

## Structure

| Directory            | Contents                                                                                       |
| -------------------- | ---------------------------------------------------------------------------------------------- |
| `src/routes`         | screens: main screen, note editor, settings                                                    |
| `src/lib/components` | cards, selection, note form, settings, first-run screen, notices                               |
| `src/lib/editor`     | note editor (Tiptap), TODO editor, their toolbars                                              |
| `src/lib/domain`     | note model with validation, views, search, TODO operations, dates, sorting                     |
| `src/lib/markdown`   | Markdown ↔ editor document and TODO list, card previews, export                                |
| `src/lib/platform`   | platform interfaces and their web version (for Capacitor/Tauri), sharing, speech and recording |
| `src/lib/storage`    | IndexedDB repositories and actions on notes (archive, trash, copies, labels), import           |
| `src/lib/state`      | settings, loaded notes, filters, messages, navigation                                          |
| `src/service-worker` | offline support                                                                                |

## Data

Notes and attachments are kept in the IndexedDB database `dominikcz/memo`, settings in `localStorage` under `dominikcz/memo:settings`. An attachment is a reference to the original file where the File System Access API allows it, and a copy elsewhere. Files are never embedded in the text of a note.

## Saving

A note is written shortly after each change and again when the editor is left or the tab is hidden. A new note is created once something is written in it. Attachments removed from a note are deleted when the editor is closed, so that undo can bring them back. Notes in the trash keep their attachments. An action on several notes changes all of them or none.

## Undo and questions

Deleting notes, labels and colors, renaming labels and emptying the trash can be undone from a message for ten seconds. Messages are [svelte-sonner](https://github.com/wobsoriano/svelte-sonner) toasts; the rest of the app reports them through `state/notices.svelte.ts`. The screen changes before the storage does, and goes back if storing fails (`state/undo.ts`). The actions in `storage/note-actions.ts` return their own undo, which puts back only what they changed, so later edits stay; permanently deleted notes and attachments are kept in memory until then. Questions are asked with `dialogs.ask()`, never with `confirm()`; only leaving the page with unsaved changes uses the warning of the browser.

Colors are chosen with ready swatches and the editor of [svelte-awesome-color-picker](https://github.com/Ennoriel/svelte-awesome-color-picker). The note editor (Tiptap) is the only part loaded on demand.

## Content format

A note is free-form Markdown. A TODO list keeps its photos and recordings first, then the tasks:

```md
![Photo](memo://attachments/<id>)

[voice.wav](memo://attachments/<id>)

- [ ] ★ Important task [remind:2027-01-15 09:30]
  - [ ] Subtask
- [x] Done task [done:2027-01-10 18:05:12.000]
```

The `[done:…]` time is recorded when a task is checked, so that done tasks can be listed in the order of completion at any time.

Turning a note into a TODO list makes every paragraph, heading, table row and line of code a task with plain text. Switching back before any edit restores the original. Editing an existing list keeps the formatting and links of the tasks whose text did not change.

Raw HTML from Markdown is shown as text and never executed.

## Export and sharing

Export gives one `.md` file for a single note without attachments, otherwise a `.zip` with a `.md` file per note and the attachments in `media/`. Sharing uses the share sheet of the system, or copies the Markdown to the clipboard where there is none.

Every exported note carries its metadata in front matter, so that importing it restores the note:

```yaml
---
labels: ['Work']
color: '#e5484d'
important: true
remind: '2027-01-15 09:30'
type: note
id: 5f0c…
created: 2027-01-10T17:00:00.000Z
updated: 2027-01-11T08:30:00.000Z
archived: true
media: { 'media/clip.webm': 'audio/webm' }
---
```

`media` lists only the types that file names do not tell.

A backup is such a `.zip` with every note but the deleted ones, plus `memo-settings.json`. The file holds the settings without what belongs to the device (first-run screen, dictation consent, time of the last backup).

## Import

`markdown/import.ts` reads Markdown and `storage/import.ts` plans the import of the chosen files, ZIP archives included, and stores it: attachments first, then all notes in one transaction. A note with the same `id` and `updated` is skipped (or taken out of the trash), another version of it is added as a copy. Front matter that is not understood stays in the note as a `yaml` block. Settings from a backup are restored only on request and never remove a color that notes here use; trash settings that would delete notes at once are left as they were.

## Dictation and recording

Speech is recognized on the device when the browser reports its model as available, otherwise by the service of the browser. A phrase works like typing: it goes where the cursor is and replaces the selection. Recordings are made with `MediaRecorder`; sound alone is saved as `.weba`, `.ogg` or `.m4a`, depending on what the browser can write.
