# Memo: technical documentation

What the app does is described in the [README](README.md).

Memo is a static PWA without a backend: Svelte 5 (runes), SvelteKit 3, TypeScript and Vite. The note editor is built on Tiptap, Markdown is processed with `mdast` and `micromark`, data is stored in IndexedDB (`idb`), ZIP files are made with `fflate` and the icons come from Lucide.

## Getting started

Requires Node.js with npm. The app runs in the `/memo/` subdirectory (set in [base-path.js](base-path.js)).

```sh
npm install
npm run dev            # http://localhost:5173/memo/
npm run build          # static build in build/
npm run preview        # after a build: http://localhost:4173/memo/
```

## Build and hosting

On a host, the contents of `build/` must be available under `/memo/`. The server must redirect `/memo` to `/memo/` and return `200.html` for unknown addresses (e.g. `/memo/note/<id>`). The service worker (offline support) works only in the build, over HTTPS or on `localhost`.

The end of the settings shows the version from `package.json`, in a build followed by the commit it was made from (`v0.9.3@1a2b3c4`).

## Quality

```sh
npm run check      # types and Svelte
npm run lint       # Prettier + ESLint
npm run test:unit  # Vitest
npm run test:e2e   # Playwright against a fresh static build
```

## Structure

| Directory            | Contents                                                                   |
| -------------------- | -------------------------------------------------------------------------- |
| `src/routes`         | screens: main screen, note editor, settings                                |
| `src/lib/components` | cards, selection, note form, settings, first-run screen, notices           |
| `src/lib/editor`     | note editor (Tiptap), TODO editor, their toolbars                          |
| `src/lib/domain`     | note model with validation, views, search, TODO operations, dates, sorting |
| `src/lib/markdown`   | Markdown ↔ editor document and TODO list, card previews, export            |
| `src/lib/platform`   | platform interfaces and their web version (for Capacitor/Tauri), sharing   |
| `src/lib/storage`    | IndexedDB repositories and actions on notes (archive, trash, copies)       |
| `src/lib/state`      | settings, loaded notes, filters, messages, navigation                      |
| `src/service-worker` | offline support                                                            |

## Data

Notes and attachments are kept in the IndexedDB database `dominikcz/memo`, settings in `localStorage` under `dominikcz/memo:settings`. An attachment is a reference to the original file where the File System Access API allows it, and a copy elsewhere. Files are never embedded in the text of a note.

## Saving

A note is written shortly after each change and again when the editor is left or the tab is hidden. A new note is created once something is written in it. Attachments removed from a note are deleted when the editor is closed, so that undo can bring them back. Notes in the trash keep their attachments. An action on several notes changes all of them or none.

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

Export gives one `.md` file for a single note without attachments, otherwise a `.zip` with a `.md` file per note and the attachments in `media/`. Labels, color, importance and due date go into the front matter. Sharing uses the share sheet of the system, or copies the Markdown to the clipboard where there is none.
