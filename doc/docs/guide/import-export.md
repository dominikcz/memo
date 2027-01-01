---
title: Import, export and sharing
order: 7
---

# Import, export and sharing

Your notes are plain Markdown underneath, a format that many other apps can read. You can take them out of Memo whenever you like.

## Making a backup

Memo keeps your notes in one browser, or in the app, and nowhere else, so this is worth doing now and then.

<Steps>

1. **Open the settings**
   Press <span class="icon i-settings"></span> and find **Backup**.

2. **Make a full backup**
   You get one ZIP file. Keep it somewhere other than this device.

</Steps>

The backup has your notes with their labels, colors, dates and attachments, the archive included, and your settings. Deleted notes are left out. If an attached file could not be read, Memo tells you which one was left out. The settings page shows when you last made a backup.

## Exporting notes

To take out one note, open it and choose **Export** in the <span class="icon i-ellipsis-vertical"></span> menu at the top. A note without attachments becomes a single `.md` file. With attachments you get a ZIP with the files next to it. To export several, [select them](./organizing#several-notes-at-once) and choose **Export** in the <span class="icon i-ellipsis-vertical"></span> **More actions** menu.

## Importing

Press <span class="icon i-file-up"></span> **Import files** under **Backup** in the settings and choose one or more files. While you have no notes, the main screen offers it too.

| File | What becomes of it |
| --- | --- |
| A backup, or a ZIP or `.md` exported from Memo | The notes return as they were |
| Other Markdown and text files | A note or a TODO list; Memo asks if it cannot tell |
| Pictures, sound and video | A note with the file attached |

With a backup, Memo asks whether to restore the settings too. Colors and labels you already use stay, and nothing gets deleted.

<div class="shots">
<figure>
<Image src="/screenshots/guide/import-light.png" dark="/screenshots/guide/import-dark.png" alt="Memo asking whether each file should become a note or a list" />
<figcaption>You decide, for each file or for all of them</figcaption>
</figure>
</div>

If you choose a Markdown file together with the pictures it uses, Memo puts them back in their places.

### Importing the same thing twice

Nothing gets overwritten:

- a note you already have is skipped
- a note that is in the trash comes back out
- if the note has changed since the export, the imported version is added next to it with "(copy)" in the title

## Moving to another device

Make a backup on the old device, send the ZIP to the new one and import it there. This is a copy, not a connection: later changes on one device do not reach the other.

Do the same to change browsers, or to go from the browser to the Android app on the same phone.

## Sharing

**Share** is in the <span class="icon i-ellipsis-vertical"></span> menu of an open note, and in **More actions** for selected ones. On a phone it opens the usual sharing menu, so you can send the note by message or e-mail. Where there is no such menu, Memo copies the text to the clipboard. The text is Markdown, which many apps understand.

Attachments are included when the system can take them. If it cannot, Memo offers them with **Download files**, so you can attach them to your message yourself.

**Copy formatted** puts the note on the clipboard as formatted text, to paste into an e-mail or a document: headings, lists, tables and boxes for tasks. Where formatting is not accepted, as in messengers or Notepad, you get tidy plain text without Markdown marks. Photos and recordings are only named; **Download files** gets them.
