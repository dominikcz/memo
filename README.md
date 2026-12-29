# Memo

Local, private notes and TODO lists in Markdown (SvelteKit, static PWA). No accounts, cloud or backend; data lives in the browser's IndexedDB.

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

| Directory            | Contents                                                        |
| -------------------- | --------------------------------------------------------------- |
| `src/lib/domain`     | note model with validation, due dates, filters and sorting      |
| `src/lib/markdown`   | Markdown ↔ editor document, previews, tasks                     |
| `src/lib/editor`     | Tiptap schema and component, toolbar                            |
| `src/lib/platform`   | platform interfaces and their web version (for Capacitor/Tauri) |
| `src/lib/storage`    | IndexedDB repositories                                          |
| `src/lib/components` | card, note form, notices                                        |

## Content format

```md
- [ ] ★ Important task [remind:2027-01-15 09:30]
  - [ ] Subtask

![Photo](memo://attachments/<id>)
```

Raw HTML from Markdown is shown as text and never executed.

## Out of MVP scope

Import/export, notifications and a reminder list, label management and custom colors, audio/video recording (existing files can be attached), Capacitor and Tauri.
