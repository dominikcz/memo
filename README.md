# Memo

**Notes and TODO lists that stay yours.** No account, no cloud, no tracking: what you write is kept on your device, as plain Markdown. Use it in your browser, install it from there like an app, or take the native app for Android.

![The main screen of Memo with notes, TODO lists and pictures](doc/public/screenshots/guide/home-light.png)

## Write it down, find it later

- **Just start typing.** There is no save button: everything is saved as you write.
- **Notes with structure:** headings, bold and italic, lists, checkboxes and tables.
- **Photos, audio and video** attached to any note and browsed right on its card. Record them or take a picture without leaving the note.
- **Dictate** instead of typing, where your browser or phone can recognize speech. You see that it is listening and what it hears, and you can fix a passage by selecting it and saying it again.
- **Search** titles, content and labels. Accents do not matter: `zolw` finds `Żółw`.
- **Labels, colors and stars** to keep things in order. Add a label or a color of your own right where you write, and rename a label everywhere at once.
- **Bring your files:** Markdown, text, pictures and recordings become notes, and an export of Memo comes back as it was.

## TODO lists that keep up with you

- Press Enter for the next task. Drag to reorder, swipe or press Tab to make a subtask.
- Check a task with subtasks and Memo offers to check them too.
- Star what matters and give tasks a due date.
- Done tasks stay in place, move to the end or fold away, as you prefer.
- Changed your mind? Undo.

## Everything in its place

**Notes**, **Important**, **Reminders**, **Archived** and **Deleted** are one menu away. Hold a card to select several, then archive, label, share, export, duplicate or delete them at once. Sharing gives Markdown; **Copy formatted** gives text ready to paste into an e-mail or a document.

<p>
  <img src="doc/public/screenshots/guide/phone-light.png" width="260" alt="Memo on a phone" />
  <img src="doc/public/screenshots/guide/views-light.png" width="260" alt="The menu of views on a phone" />
  <img src="doc/public/screenshots/guide/selection-light.png" width="260" alt="Actions on two selected notes" />
</p>

Deleted something by mistake? Press **Undo**. Deleted notes also wait in the trash, which you empty yourself or let Memo empty after as many days as you choose.

## Make it yours

Light or dark, your accent color, a list or a grid, the font and its size, the way dates are written and the way note colors look. The settings show you the effect before you leave them.

![Choosing the accent color in the settings](doc/public/screenshots/appearance.png)

![Memo in the dark color scheme](doc/public/screenshots/guide/home-dark.png)

## Three ways to use it

|                | In the browser                                      | Installed from the browser (PWA)                     | Android app              |
| -------------- | --------------------------------------------------- | ---------------------------------------------------- | ------------------------ |
| Runs on        | Any modern browser, on a computer or a phone        | Computers, Android, iPhone and iPad                  | Android 8 or newer       |
| Notes are kept | In that browser                                     | In the same browser; on an iPhone, apart from Safari | In the app's own storage |
| Reminders      | Only while Memo is running                          | Only while Memo is running                           | Also when Memo is closed |
| Attached files | Usually linked in Chrome and Edge, copied elsewhere | As in the browser                                    | Copied                   |
| Offline        | After the first visit                               | After the first visit                                | Always                   |

The Android app is not in any store yet. Download the `.apk` file of the [latest release](https://github.com/dominikcz/memo/releases/latest) and open it on your phone; Android asks you to allow installing from outside a store. A newer version installs over the old one and keeps your notes. There is no native app for the iPhone yet: install the web version there.

### What to watch out for

Whichever you choose, **your notes exist only where you wrote them**. There is no synchronization, not even between the browser and the app on one phone, and nobody can recover notes that are gone. A lost or broken device takes them along. So use **Make a full backup** in the settings now and then, and keep the file somewhere else. It holds your notes, the archive and your settings, without deleted notes; **Import files** brings it back, in any of the versions.

A backup is also safe with others: **Save an encrypted backup** makes one that opens only with your **key card**, a card with a QR code that Memo makes for you to print. Keep the file in any cloud or send it by e-mail, and the card with your important documents: without it nobody can open the backup, not even you.

**In the browser**

- Clearing the data of the site, or all browsing data, deletes your notes. Cleaning programs can do it too.
- A browser may delete them by itself when the device runs short of space. Safari does it after seven days of use in which you did not open Memo. Memo asks the browser not to do that; in the settings, under **Backup**, you can see whether it agreed.
- Notes written in a private window disappear with it.
- Each browser, each profile and each address of Memo has its own notes.

**Installed from the browser**

- On a computer and on Android it is still the same browser underneath, so clearing its data deletes your notes here as well. When you uninstall Memo, do not agree to delete its data if you want to keep them.
- On an iPhone or iPad the installed Memo starts empty, because it does not see what you wrote in Safari. Install it first, then write. It is spared the seven-day rule, but removing it deletes its notes.

**Android app**

- Clearing the data of a browser does not touch it. Uninstalling the app, or clearing its data in the settings of the phone, deletes your notes.
- It keeps no copy in the cloud, not even in the backup of your Google account.
- After you force it to stop, reminders wait until you open it again.

More about it is in the guide: [Privacy and storage](doc/docs/guide/privacy.md).

## Private by design

- Your notes stay on your device unless you share or export them. The one exception is dictation: unless your browser or phone can recognize speech on the device, it may send the recording to a service, so Memo asks first.
- Nothing is locked in: take a note away as Markdown, or many of them with their attachments as a ZIP.

## Good to know

- Dictation does not work in some versions of Microsoft Edge, whose speech service refuses the connection, nor in Firefox on Android, which cannot recognize speech yet. Chrome and Firefox on a computer work; on a phone, the microphone on the keyboard is a good replacement.
- Where an attached file is only linked, keep the original where it is: a note loses what you move or delete.
- Due dates are listed under Reminders. Memo can also notify you about them. The web version does it only while it is running, and a phone may put it to sleep, so do not rely on it for what you must not miss.
- Memo speaks English, Czech, French, German, Polish and Ukrainian. It starts in the language of your browser or phone, and you can pick another in the settings. The guide is in English and Polish.
- **Found a mistake in a translation?** Please [report it on GitHub](https://github.com/dominikcz/memo/issues): the language, the text as you see it and how it should read. Most of the translations have not been checked by native speakers yet, so every report helps.
- The web version should work in any modern browser. It is tested mostly in Chrome, Edge and Firefox.

## For developers

Running your own copy, hosting, the data format and the code are described in the [technical documentation](TECHNICAL.md).

## License

Memo is free software: you can use, study, share and change it under the [GNU General Public License](LICENSE), version 3 or later. An [additional permission](APP-STORE-EXCEPTION.md) allows distributing it through app stores. See [CONTRIBUTING.md](CONTRIBUTING.md) if you want to help.

Copyright (C) 2026-2027 Dominik Czechowski
