# Memo: technical documentation

What the app does is described in the [README](README.md).

Memo is a static PWA without a backend, also packed as an Android app with Capacitor: Svelte 5 (runes), SvelteKit 3, TypeScript and Vite. The note editor is built on Tiptap, Markdown is processed with `mdast` and `micromark`, data is stored in IndexedDB (`idb`), ZIP files are made with `fflate`, texts are compiled by Paraglide JS and the icons come from Lucide.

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

- Apache: `.htaccess`, needs `mod_rewrite` and `AllowOverride All`, or at least `FileInfo Indexes Options=MultiViews`. The last one is for the documentation, which turns `MultiViews` off: with it Apache answers addresses like `doc/troubleshooting` with 404, because of the Markdown file of the same name. Where this is not allowed, the documentation answers with 500 and the app keeps working.
- IIS: `web.config`, needs the [URL Rewrite](https://www.iis.net/downloads/microsoft/url-rewrite) module.

Other servers need the same rules by hand, for the app and again for the documentation in `doc/`. The service worker (offline support) works only in the build, over HTTPS or on `localhost`; it leaves the documentation to the server, so the documentation is not available offline. **Help** in the settings links to it; the link works only where both are deployed, not in `npm run dev` or `npm run preview`.

After every push to `main`, [pages.yml](.github/workflows/pages.yml) runs `npm run build` and publishes the result at <https://dominikcz.github.io/memo/>. GitHub Pages cannot rewrite addresses; it shows `404.html` for those without a file. So the workflow sets `SPA_FALLBACK=404.html`, which names the page of the app so, and adds an `index.html` for the main page. The app then works at all of its addresses, though with the status 404. The documentation keeps its `200.html`, and [build-docs.js](build-docs.js) copies it to the address of each of its pages. All sites of `dominikcz.github.io` share one origin, so they could read the notes and key cards kept there.

The end of the settings shows the version from `package.json`, in a build followed by the commit it was made from (`v0.9.3@1a2b3c4`).

## Android app

The app in [android](android) is the same code in a web view, made with [Capacitor](https://capacitorjs.com). It needs JDK 21 and the Android SDK (platform 37 and its build tools), with `JAVA_HOME` and `ANDROID_HOME` set; Android Studio is not needed.

```sh
npm run build:app                     # web part into build-app/, copied into android/
npm run run:android                   # the same, then installs and starts it on a phone
cd android
./gradlew assembleDebug               # android/app/build/outputs/apk/debug/app-debug.apk
```

`build:app` is `vite build --mode app`: no subdirectory, no service worker, no documentation, and `src/hooks.client.ts` takes the services from `src/lib/platform/capacitor`. Neither build has the code of the other. The number of the version comes from `package.json`.

There is no native code of ours: `android/` is the project Capacitor generates, with our icons, colors, permissions and backup rules. The app talks to the phone from TypeScript, through ready-made plugins, in `src/lib/platform/capacitor`:

| File               | What it does                                                                                                                                                | Plugin                                                                         |
| ------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------ |
| `database.ts`      | SQLite database with the notes and settings, as JSON the app makes and checks, and the list of attachments. The encryption of the plugin is not used.       | `@capacitor-community/sqlite`                                                  |
| `files.ts`         | attachments, and temporary copies for other apps; written in pieces of 6 MB, because plugins accept only text                                               | `@capacitor/filesystem`                                                        |
| `transfer.ts`      | the share sheet, saving to the Downloads folder, formatted text on the clipboard, printing                                                                  | `@capacitor/share`, `@capgo/capacitor-file-sharer`, `@capgo/capacitor-printer` |
| `speech.ts`        | dictation with the speech service of the phone, on the device where it can; a service ends after each phrase, so it is started again until it hears nothing | `@capgo/capacitor-speech-recognition`                                          |
| `notifications.ts` | due dates planned ahead                                                                                                                                     | `@capacitor/local-notifications`                                               |
| `index.ts`         | “Back”, the bars of the system, the splash screen                                                                                                           | `@capacitor/app`, `@capacitor/splash-screen`                                   |

The storage of a web view is not used for notes, because the system may delete it when space runs out. Clearing the data of a browser has no effect on the app either way. Settings are copied to `localStorage` only for the script in `app.html`.

Saving to Downloads adds a number to a name that is taken, and the plugin does not tell. So the app lists its files there before and after, and names the new one in its message (`capacitor/transfer.ts`).

Android does not know the type of `.weba`, the sound recordings of Memo, and grays such files out in its file dialog when asked for sounds. So files of an unknown type are allowed too, and the name decides (`platform/file-input.ts`).

A web view shows a sign of its own instead of the first frame of a video, unless it is asked for a moment in it (`#t=0.001`). Recordings of Firefox need a repair, see [Dictation and recording](#dictation-and-recording).

Due dates are planned ahead as exact alarms, so the notification comes while the app is closed and after the phone is restarted. They are planned again whenever a note is saved (`announceSoon` in `state/reminders.ts`): what is planned is compared with what should be, and only the difference is changed. After a start everything is planned once more, because Android drops the alarms of an app stopped by force. At most the nearest 200 are planned.

Copies of the app data in the cloud of Google are turned off; only moving to a new phone (Android 12 and newer) takes the notes along.

The app is meant for [F-Droid](https://f-droid.org), so everything in it has to be free software built from source: no Google Play services, no Firebase. An app signed with another key cannot replace an installed one, so notes have to be moved with a backup when changing from a debug build to a published one.

### Releases

The app is published in [GitHub Releases](https://github.com/dominikcz/memo/releases). GitHub builds it ([release.yml](.github/workflows/release.yml)), but the key stays with the author, so the file is signed by hand:

1. Set the version with `npm version 1.2.3 --no-git-tag-version`, commit it and push it with its tag: `git tag v1.2.3`, then `git push origin main v1.2.3`. A tag that differs from `package.json` stops the build.
2. When the workflow ends, its summary links to the unsigned app and to the draft of the release. Download the app.
3. Sign it with `npm run sign:app -- path/to/memo-1.2.3-unsigned.apk` ([sign-apk.js](sign-apk.js)). It asks for the password and puts `memo-1.2.3.apk` next to the file.
4. Add `memo-1.2.3.apk` to the draft, describe the changes and publish it.

Run by hand, the workflow only builds the app, to check that it can be built.

The key is made once and signs all apps of the author. It is read from `~/.android/release.p12`, or from the file in `ANDROID_KEYSTORE`:

```sh
keytool -genkeypair -storetype PKCS12 -keystore release.p12 -alias release -keyalg RSA -keysize 4096 -validity 18250 -dname "CN=Dominik Czechowski"
```

Without the key or its password no update can ever be installed over a published app, so both need a copy in another place. They must never get into the repository.

The same commit always gives the same unsigned file, byte for byte. This lets F-Droid build the app by itself, compare it with the release and publish it with the signature of the author, so the two can replace each other on a phone. So nothing that changes from build to build, like the time or a path, may get into the app. To check it, build a commit in two folders and compare the files:

```sh
npm ci && npm run build:app
cd android && ./gradlew clean assembleRelease --no-build-cache
```

## Quality

```sh
npm run check          # types and Svelte
npm run lint           # Prettier + ESLint
npm run test:unit      # Vitest
npm run test:e2e       # Playwright against a fresh static build, in Chromium
npm run test:e2e:ff    # the same tests in Firefox, slower
npm run test:e2e:full  # both, for CI
```

While working, run `test:e2e`; `test:e2e:ff` is for changes that depend on the browser and before a release. What the tests need from each browser, such as a fake camera, is set in `playwright.config.ts`.

## Licenses

Memo is under the GNU GPL, version 3 or later, with an exception for app stores ([LICENSE](LICENSE), [APP-STORE-EXCEPTION.md](APP-STORE-EXCEPTION.md)). Most licenses of libraries require their text to come with the app, so the settings link to a page with all of them. The plugin in [licenses.ts](licenses.ts) makes the list while building, from the modules that ended up in the files, and puts it into the page, so it also works offline. In development the page shows only Memo.

Libraries that Gradle adds to the Android app cannot be found this way. They are listed by hand in the same file, with their texts in [licenses](licenses). After a change of the plugins, compare the list with `./gradlew :app:dependencies --configuration releaseRuntimeClasspath`.

## Structure

| Directory            | Contents                                                                                                                     |
| -------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| `src/routes`         | screens: main screen, note editor, settings                                                                                  |
| `src/lib/components` | cards, selection, note form, settings, first-run screen, notices                                                             |
| `src/lib/editor`     | note editor (Tiptap), TODO editor, their toolbars                                                                            |
| `src/lib/domain`     | note model with validation, views, search, TODO operations, dates, sorting                                                   |
| `src/lib/markdown`   | Markdown ↔ editor document and TODO list, card previews, export                                                              |
| `src/lib/platform`   | platform interfaces, their registry and the web version: files, settings, sharing, speech, recording, updates, notifications |
| `src/lib/storage`    | IndexedDB repositories and actions on notes (archive, trash, copies, labels), import, putting exports and backups together   |
| `src/lib/state`      | settings, loaded notes, filters, messages, navigation                                                                        |
| `src/service-worker` | offline support                                                                                                              |

## Platform services

Everything that differs between a browser, Capacitor and Tauri is described in `platform/types.ts`: stores, settings, file picker, media, sharing, speech, capture, protection of the data, updates, notifications, other open windows and the address of the documentation. The app asks `platform()` from `platform/registry.ts` for them. The web version is `platform/web.ts` and the Android one `platform/capacitor/index.ts`; `src/hooks.client.ts` provides one of them at start and then loads the settings. Texts that would be wrong elsewhere, such as where to allow notifications, are part of the platform too (`texts`). ESLint forbids importing an implementation anywhere else, and forbids the platform to import `state`, `components` or `editor`: what is shared or saved is put together in `storage/outgoing.ts`, and the platform only passes it on.

## Languages

The texts are in `messages/`, one YAML file per language; `en.yaml` (American English) is the base. [Paraglide JS](https://paraglidejs.com) compiles them to typed functions in `src/lib/paraglide` (not in the repository): `m['selection.archived']({ count })`. Vite does it by itself, also while a file is edited; `npm run check` and `npm install` do it with `npm run i18n`. The languages are listed in `project.inlang/settings.json`, and their names in `src/lib/i18n.ts`.

- A text with a number is a group of plural forms, and its parameter is called `count`. The forms are `one`, `few` (Polish, Czech and Ukrainian) and `other`, which is used for all remaining numbers. There is no `many`: counts are whole numbers, and a separate form would only matter for fractions (or for millions in French).
- Whole sentences are translated, never put together from pieces, because the order and the forms of words differ.
- The build does not mind a missing text and shows the English one. `src/lib/messages.spec.ts` does: it compares the keys, parameters and plural forms of every language.
- The language is a setting, and `getLocale` of Paraglide is told to read it (`state/settings.svelte.ts`). As the settings are reactive, a new language is shown without a reload. A text must therefore be asked for when it is shown, not kept in a constant.
- `domain` has no texts, only identifiers such as `deadline`; the components turn them into words.

The documentation is in English and Polish: `doc/docs` and, with the same names of files, `doc/docs/pl`, joined by `locales` in [doc/greg.config.ts](doc/greg.config.ts). A change goes into both. Polish headings have the English anchors (`{#due-dates}`), so that links and switching the language keep working, and names of buttons are those of `messages/pl.yaml`. Its screenshots are in `doc/public/screenshots/pl`. **Help** in the settings opens the version given by `docsPath` in `src/lib/i18n.ts`.

To add a language, copy `en.yaml`, translate it, and add the language to `project.inlang/settings.json` and `LANGUAGES`.

The YAML plugin of Paraglide is not in the npm registry, so it is installed from GitHub, pinned to a commit in `package-lock.json`. npm refuses such packages by default; `.npmrc` allows them for the direct dependencies of this project (`allow-git=root`).

Mistakes in translations are reported as [issues on GitHub](https://github.com/dominikcz/memo/issues).

## Updates and keeping the data

A new build brings a new service worker, which waits while any tab still uses the old one, so reloading alone does not update the app. The app says that a new version is ready, and **Reload** switches to it (`platform/updates.ts`). It looks for one when the page is loaded, when the tab comes back to the front and every hour.

Once there are notes, the app asks the browser to keep its data (`navigator.storage.persist()`), so that it is not deleted to free space. Chromium decides by itself, Firefox asks the user. The **Backup** settings show the result.

## Data

In a browser, notes and attachments are kept in the IndexedDB database `dominikcz/memo`, settings in `localStorage` under `dominikcz/memo:settings`. An attachment is a reference to the original file where the File System Access API allows it, and a copy elsewhere. Files are never embedded in the text of a note.

A browser may drop the connection to the database, as phones do to an app in the background. `withDatabase()` in `storage/db.ts` then opens it again and repeats the operation, which is always a single transaction. Settings changed in one tab are taken over by the others through the `storage` event, because every save writes all of them; notes are not synchronized between tabs.

## Saving

A note is written shortly after each change and again when the editor is left or the tab is hidden. A new note is created once something is written in it. Attachments no note refers to are deleted when the app is started the next time, unless it is open in another tab (`state/leftovers.ts`): until then undo, or pasting a photo cut from one note into another, can bring them back. Deleting a note for good deletes its attachments at once. Notes in the trash keep their attachments. An action on several notes changes all of them or none.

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

Export gives one `.md` file for a single note without attachments, otherwise a `.zip` with a `.md` file per note and the attachments in `media/`. Sharing uses the share sheet of the system, or copies the Markdown to the clipboard where there is none. What cannot go along is offered as files to download.

**Copy formatted** puts HTML on the clipboard, with tidy plain text without Markdown beside it for places that take no formatting (`markdown/html.ts`). Tasks become `☐`/`☑`, attachments are named only, and HTML written in a note stays text.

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

A backup is such a `.zip` with every note but the deleted ones, plus `memo-settings.json`. The file holds the settings without what belongs to the device (first-run screen, dictation consent, time of the last backup, key card).

## Encrypted backup

An encrypted backup (`.memo`) is the same `.zip`, locked with a key card (`storage/encryption.ts`). Everything is done by Web Crypto. Files of version 1 have to open in every later version; a sample in `encryption.spec.ts` watches over it.

**The key card** is drawn by the app as SVG (`components/key-card.ts`), so it appears at once and prints sharp; a PNG is made of it only when saved as a picture. It holds a random key of 256 bits. Its code (`domain/key-code.ts`) is the number `key × 2^24 + key mod (2^24 − 3)`, written with 56 characters of the [Crockford alphabet](https://www.crockford.com/base32.html), so a mistake in copying is noticed. The QR code says `IO.GITHUB.DOMINIKCZ.MEMO:KEY:1:` and the code; capital letters keep it small. It is read from what the picture shows, so a card survives being scaled, compressed or photographed. [qr](https://github.com/paulmillr/qr) makes and reads the QR codes.

**The file**, with numbers in big-endian order:

| Bytes    | Contents                                                                          |
| -------- | --------------------------------------------------------------------------------- |
| 31       | `io.github.dominikcz.memo:backup`; import goes by it, not by the name of the file |
| 1        | version, `1`                                                                      |
| 4        | length of the header                                                              |
| header   | JSON: `{"keys":[{"kind":"card","number":"7YT8-8JH1","iv":"…","key":"…"}]}`        |
| the rest | pieces of 1 MiB (the last one may be shorter), each with a 16-byte tag            |

- Every file has a random AES-256-GCM key. `key` is that key encrypted with AES-256-GCM, nonce `iv` and the key of the card, both in Base64. The key of the card is HKDF-SHA-256 of the 32 bytes with no salt and `io.github.dominikcz.memo:card-lock:1` as the info.
- The nonce of a piece is 7 zero bytes, its index in 4 bytes, and `1` for the last piece or `0`. Everything before the first piece is its additional data. So nothing can be changed, moved or cut off unnoticed.
- `number` only tells the user which card is needed. It is 40 bits of HKDF with `io.github.dominikcz.memo:card-number:1`, as 8 characters. Two cards may have the same number, so Memo goes by whether a card decrypts `key` (`opensBackup`).
- `keys` is a list so that another way of opening a backup, such as a password, can be added. Kinds that are not known are skipped.

There is no public-key cryptography in it, which is what quantum computers are expected to break; for AES and HKDF, 256 bits leave a wide margin.

Whoever keeps the file can see its size and when it was made, and nothing of the notes.

The codes of the cards are kept with the settings of the device (`keyCards`), next to notes that are not encrypted there either. They are never put into a backup. The first card locks new backups. The others did so before, and still open theirs; a card that never locked any (`used`) is dropped when replaced, and replaced without a warning. One that comes from elsewhere counts as used. A device that has no card takes over the one that opened a backup when the settings are restored from it.

A card is printed by `transfer.print`, no larger than the upper half of an A4 page. In a browser, `app.css` leaves out the page while a `.print-sheet` is there. The web view of Android ignores `window.print`, and its share sheet has no printing for other apps, so the app uses a plugin; it answers before the print dialog is there, so the app waits until it is paused.

A picture is never made with `canvas.toBlob`: a web view encodes it when idle, which took 4 s on a phone, against 0.05 s of `toDataURL` (`fileFromDataUrl` in `domain/files.ts`).

Backing up and importing block the app with a dialog that shows the stage, one bar for the whole work and, once it can be told, the time left (`state/progress.svelte.ts`). Each stage has a weight, taken from how long it took on a phone; `transfer.writingCost` says how slow writing a file is on the platform. Attachments count by their sizes, and on a phone also while one of them is being written, as a single video may be most of a backup. ZIP files are packed and unpacked in one go, which holds the page up, so the bar stands meanwhile.

Files cross to the phone as Base64 in pieces of 6 MB (`capacitor/files.ts`): with pieces of 768 KB a phone wrote 6 MB a second, with these 14.

**Share** is offered where any file can be shared: in the Android app and in Safari. Chromium shares only files of the kinds it knows (`sharesAnyFile` in `platform/transfer.ts`).

## Import

`markdown/import.ts` reads Markdown and `storage/import.ts` plans the import of the chosen files, ZIP archives included, and stores it: attachments first, then all notes in one transaction. A note with the same `id` and `updated` is skipped (or taken out of the trash), another version of it is added as a copy. Front matter that is not understood stays in the note as a `yaml` block. Settings from a backup are restored only on request and never remove a color that notes here use; trash settings that would delete notes at once are left as they were.

## Notifications

The Android app plans them ahead, see [Android app](#android-app). A web app cannot plan a notification ahead without a push server, and Memo has none. So the running app reads the notes every 15 seconds and when it comes back to the front (`state/reminders.ts`), and the platform shows what became due since the last time (`platform/notifications.ts`), which it remembers in `localStorage`. The notifications are shown through the service worker, because Android requires it; a tap on one opens the note.

## Dictation and recording

Speech is recognized on the device when the browser reports its model as available, otherwise by the service of the browser. The language is that of the app or the one picked in the settings (`speechLocale` in `src/lib/i18n.ts`). A phrase works like typing: it goes where the cursor is and replaces the selection. Recordings are made with `MediaRecorder`; sound alone is saved as `.weba`, `.ogg` or `.m4a`, depending on what the browser can write.

In the note editor a link to an audio or video attachment with plain text is a node of its own (`recording` in `editor/schema.ts`): a player with the name and a button that removes it. In Markdown it stays the same link.

Firefox does not mark the pieces of sound in a WebM file as places to start from, though all of them are. Chromium, and so the Android app, then cannot jump in such a recording, nor play it after having been idle. The marks are added when a recording is made, attached or imported (`storage/recordings.ts`); nothing else in the file changes. One stored earlier is repaired when it fails to play. A linked file is not touched: a repaired copy takes its place.

On Android, Chrome hands dictation over to “Speech Recognition and Synthesis from Google” (`com.google.android.tts`; before Android 12, to the Google app), which has a permission for the microphone of its own. Without it the page gets `not-allowed`, as if it was refused itself. So `platform/speech.ts` asks for the state of the permission: when the page has it, the service is the one that lacks it. A browser that may not use the camera in the settings of the phone refuses every page at once, with the same error as for a blocked page, so the message there begins with those settings (`platform/recorder.ts`).

Firefox on Android refuses a request for camera and microphone together, without asking, when the microphone is already allowed for the site. After such a refusal the recorder asks for the camera and the microphone one by one (`platform/recorder.ts`).

## Phone screens

`translate="no"` in `app.html` keeps browsers from translating the page. Chrome does it without asking when set so, and replaces text that Svelte and the editor look after: old texts stay beside new ones. Memo has languages of its own.

The viewport has `interactive-widget=resizes-content`, so the on-screen keyboard shrinks the page and what sits at its bottom (dictation panel, messages) stays visible. The system bars take the background color of the app: `meta[name=theme-color]` follows the theme (`state/settings.svelte.ts`), while the manifest, which cannot depend on it, has the dark one. An installed app may need a day or so to pick up a changed manifest.

Chrome on Android shows a maskable icon on the splash screen of an installed web app, cut to a circle. It takes the smallest one that is large enough, and a smaller one for the launcher. Firefox takes the largest one for the launcher. So the manifest has three: `icon-maskable-332.png` and `icon-maskable-1016x1024.png`, blue to the edges, are for the launcher in Chrome and in Firefox, and `icon-splash-512.png`, between them, has the logo on the background of the splash screen, where the circle cannot be seen. An icon of a launcher always fills a shape chosen by the phone, so it cannot be transparent around the logo.

The icon for Firefox is not square on purpose. Until it is restarted, Firefox adds an app to the home screen with its icon only once, and without any after that, because it destroys the copy it keeps in memory ([bug 2106885](https://bugzilla.mozilla.org/show_bug.cgi?id=2106885)). An icon it has to make square first is copied, and so escapes this. Once the bug is fixed, a square one will do.
