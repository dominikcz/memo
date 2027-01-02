# Memo

**Your notes and to-do lists, on your device.** No account, no cloud, no tracking. Memo stores your notes locally as plain Markdown. Use it in your browser, install it as a web app, or download the native Android app.

![Memo’s main screen with notes, to-do lists, and photos](doc/public/screenshots/guide/home-light.png)

## Write it down, find it later

- **Start typing.** Memo saves your changes as you write.
- **Structure your notes** with headings, bold and italic text, lists, checkboxes, and tables.
- **Add photos, audio, and video.** Take a photo or start recording without leaving the note. Browse attachments right on the note card.
- **Dictate** if your browser or phone supports speech recognition. Follow the transcript as you speak. To correct a passage, select it and say it again.
- **Search** titles, text, and labels. Accents don’t matter: `zolw` finds `Żółw`.
- **Organize notes** with labels, colors, and stars. Create a label or color as you write, or rename a label across all notes at once.
- **Import files** as notes, including Markdown, plain text, images, and recordings. You can also reimport notes you exported from Memo.

## To-do lists that keep up with you

- Press Enter to add a task. Drag tasks to reorder them. Swipe or press Tab to make a task a subtask.
- When you complete a task, Memo asks whether to mark its subtasks as done too.
- Star important tasks and set due dates.
- Keep completed tasks in place, move them to the end, or collapse them into a group.

## Everything in its place

Use the menu to switch between **Notes**, **Important**, **Reminders**, **Archived**, and **Deleted**. Press and hold a card to start selecting notes. You can then archive, label, share, export, duplicate, or delete them together.

Choose **Share** to send Markdown or **Copy formatted** to paste formatted text into an email or document.

<p>
  <img src="doc/public/screenshots/guide/phone-light.png" width="260" alt="Memo on a phone" />
  <img src="doc/public/screenshots/guide/views-light.png" width="260" alt="The menu of views on a phone" />
  <img src="doc/public/screenshots/guide/selection-light.png" width="260" alt="Actions on two selected notes" />
</p>

Deleted a note by mistake? Select **Undo** within 10 seconds. If you use the trash, you can also restore notes from **Deleted** until you empty the trash or the retention period you set expires.

## Make it yours

Choose a light or dark theme, pick an accent color, and switch between a list and a grid. Preview the font, text size, date format, and note colors in **Settings**.

![Choosing the accent color in the settings](doc/public/screenshots/appearance.png)

![Memo in the dark color scheme](doc/public/screenshots/guide/home-dark.png)

## Three ways to use it

|                | In the browser                                      | Installed from the browser (PWA)            | Android app              |
| -------------- | --------------------------------------------------- | ------------------------------------------- | ------------------------ |
| Runs on        | Modern desktop and mobile browsers                  | Computers, Android, iPhone, and iPad        | Android 8 or later       |
| Notes are kept | In the browser profile                              | With the browser, except on iPhone and iPad | In the app’s own storage |
| Reminders      | Only while Memo is running                          | Only while Memo is running                  | Also when Memo is closed |
| Attached files | Usually linked in Chrome and Edge, copied elsewhere | As in the browser                           | Copied                   |
| Offline        | After the first visit                               | After the first visit                       | Always                   |

The Android app isn’t in app stores yet. Download the `.apk` file from the [latest release](https://github.com/dominikcz/memo/releases/latest) and open it on your phone. If prompted, allow Android to install the app from that source. To update Memo without losing your notes, install the new version over the existing one.

On iPhone and iPad, install the web app from Safari. There’s no native iOS app yet.

### What to watch out for

**Memo stores your notes locally.** It doesn’t sync them across devices, browsers, or the native Android app. If you lose your device or clear its storage, you’ll need a backup to recover your notes.

In **Settings**, select **Make a full backup** regularly and keep the `.zip` file on another device. It includes your notes, archived notes, and settings, but not deleted notes.

To store a backup in the cloud or send it by email, choose **Save an encrypted backup**. You’ll need your **key card** to open the `.memo` file. Print the card with its QR code and keep it separate from the backup.

To restore either type of backup in any version of Memo, select **Import files**.

**In the browser**

- Clearing site data deletes your notes. Cleanup tools can also remove this data.
- Your browser may remove site data when storage runs low. Safari may also remove it after 7 days of Safari use without a visit to Memo. Check **Backup** in **Settings** to see whether your browser granted Memo persistent storage.
- Notes from a private browsing session disappear when the session ends.
- Different browsers, profiles, and site origins have separate storage.

**Installed from the browser**

- On computers and Android, the installed web app shares storage with the browser you installed it from. Clearing site data deletes notes in both. If you uninstall the web app, keep its data to retain your notes.
- On iPhone and iPad, the installed web app stores notes separately from Safari. It starts empty, so install it before you start writing or transfer your notes using a backup. Safari’s 7-day rule doesn’t apply to the installed app, but uninstalling it deletes its notes.

**Android app**

- Clearing browser data doesn’t affect the native app. Uninstalling Memo or clearing its app data deletes your notes.
- Android doesn’t include Memo’s data in your Google Account cloud backup.
- If you force-stop Memo, reminders resume when you reopen it.

Learn more about [privacy and storage](doc/docs/guide/privacy.md).

## Private by design

- Your notes stay on your device unless you share or export them. Memo asks before you use dictation because your browser or phone may send audio to an online speech recognition service.
- Export a single note without attachments as Markdown, or export multiple notes and their attachments as a ZIP file.

## Good to know

- **Dictation** may be unavailable in some versions of Microsoft Edge and in Firefox on Android. Try Chrome or Firefox on a computer, or use the microphone on your phone’s keyboard.
- **Linked attachments** depend on the original files. Moving or deleting a file can break the link.
- **Reminders** lists upcoming and overdue items. The web app can only send notifications while it’s running. Your phone may pause it in the background, so use a separate alarm for critical deadlines.
- **Languages:** Memo supports English, Czech, French, German, Polish, and Ukrainian. It uses your browser or phone language by default. You can change it in **Settings**. The guide is available in English and Polish.
- **Found a translation error?** [Report it on GitHub](https://github.com/dominikcz/memo/issues). Include the language, the original text, and your suggested correction. Most translations haven’t been reviewed by native speakers yet.
- **Browser support:** Memo works in modern browsers. Testing focuses on Chrome, Edge, and Firefox.

## For developers

See the [technical documentation](TECHNICAL.md) for setup instructions, hosting requirements, file formats, and an overview of the code.

## License

Memo is free software. You can use, study, share, and modify it under the [GNU General Public License](LICENSE), version 3 or later. An [additional permission](APP-STORE-EXCEPTION.md) allows distribution through app stores. To contribute, see [CONTRIBUTING.md](CONTRIBUTING.md).

Copyright (C) 2026-2027 Dominik Czechowski
