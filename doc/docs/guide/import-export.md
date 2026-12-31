---
title: Import, export and sharing
order: 7
---

# Import, export and sharing

Your notes are plain Markdown underneath, a format that many other apps can read. You can take them out of Memo whenever you like.

## Making a backup

Memo keeps your notes in one browser and nowhere else, so this is worth doing now and then.

<Steps>

1. **Open the settings**
   Press <span class="icon i-settings"></span> and find **Backup**.

2. **Back up everything**
   You get one ZIP file. Keep it somewhere other than this device.

</Steps>

The backup has your notes with their labels, colors, dates and attachments, the archive included, and your settings. Deleted notes are left out. If an attached file could not be read, Memo tells you which one was left out. The settings page shows when you last made a backup.

## Exporting notes

To take out one note, open it, press **Advanced**, then **Export**. A note without attachments becomes a single `.md` file. With attachments you get a ZIP with the files next to it. To export several, [select them](./organizing#several-notes-at-once) and choose **Export** in the <span class="icon i-ellipsis-vertical"></span> **More actions** menu.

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
<img class="light" src="/screenshots/guide/import-light.png" alt="Memo asking whether each file should become a note or a list" loading="lazy" />
<img class="dark" src="/screenshots/guide/import-dark.png" alt="Memo asking whether each file should become a note or a list" loading="lazy" />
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

## Sharing

**Share** is next to **Export**. On a phone it opens the usual sharing menu, so you can send the note by message or e-mail. Where there is no such menu, Memo copies the text to the clipboard.

Attachments are included when the system can take them. If it cannot, Memo says so, and you can export instead.
