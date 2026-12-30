# Memo

Local, private notes and TODO lists in Markdown (SvelteKit, static PWA). No accounts, cloud or backend; data lives in the browser's IndexedDB. The only exception is dictation: it uses the speech recognition of the browser, which may send the recording to an online service, so the app asks first.

## Getting started

The app runs in the `/memo/` subdirectory (set in [base-path.js](base-path.js)).

```sh
npm install
npm run dev            # http://localhost:5173/memo/
npm run build          # static build in build/
npm run preview        # after a build: http://localhost:4173/memo/
```

On a host, the contents of `build/` must be available under `/memo/`. The server must redirect `/memo` to `/memo/` and return `200.html` for unknown addresses (e.g. `/memo/note/<id>`). The service worker (offline support) works only in the build, over HTTPS or on `localhost`.

## Quality

```sh
npm run check      # types and Svelte
npm run lint       # Prettier + ESLint
npm run test:unit  # Vitest
npm run test:e2e   # Playwright against the static build
```

## Structure

| Directory            | Contents                                                                   |
| -------------------- | -------------------------------------------------------------------------- |
| `src/lib/domain`     | note model with validation, views, search, TODO operations, dates, sorting |
| `src/lib/markdown`   | Markdown ↔ editor document and TODO list, card previews, export            |
| `src/lib/editor`     | note editor (Tiptap), TODO editor, their toolbars                          |
| `src/lib/platform`   | platform interfaces and their web version (for Capacitor/Tauri), sharing   |
| `src/lib/storage`    | IndexedDB repositories and actions on notes (archive, trash, copies)       |
| `src/lib/components` | cards, selection, note form, settings, first-run screen, notices           |

## Using the app

- The main screen has a search field and a view menu: **Notes**, **Important** (starred notes and unfinished starred tasks), **Reminders**, **Archived** and **Deleted** (the trash).
- Hold a note (or press Space on it) to select several: archive or delete them, or label, share, export and duplicate them from the “More actions” menu. A group action changes all of the notes or none. The same actions are in the “Advanced” section of the editor.
- Deleting moves a note to the trash. The trash can be turned off, emptied by hand or automatically after a number of days. A setting that would delete notes at once asks first.
- Sharing uses the share sheet of the system, or the clipboard where there is none. Export downloads one `.md` file, or a `.zip` with the notes and their attachments in `media/`.

## Saving

There is no save button. A note is written shortly after each change and again when the editor is left or the tab is hidden. A new note is created once something is written in it. Attachments removed from a note are deleted when the editor is closed, so that undo can bring them back. Notes in the trash keep their attachments.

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

## Out of MVP scope

Translations, import, notifications, label management and custom note colors, audio/video recording inside the app (existing files can be attached), Capacitor and Tauri.
