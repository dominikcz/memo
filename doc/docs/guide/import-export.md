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

## Encrypted backup

Anyone who gets hold of an ordinary backup can read it. An encrypted one opens only with your **key card**, so you can keep it in any cloud, send it to yourself by e-mail or leave it with a friend.

The key card has a QR code and is made for you by Memo. There is no password to invent or remember.

<Steps>

1. **Create a key card**
   Open the settings, find **Encrypted backup** and press <span class="icon i-key-round"></span> **Create a key card**.

2. **Print the card**
   Press <span class="icon i-printer"></span> **Print the card** and keep it with your important documents. Paper does not break together with your device, and nobody can steal it over the internet. If you have no printer, save the card as a picture or as text, or copy its code into a password manager. Then press **I have put it away**.

3. **Save an encrypted backup**
   You get one file whose name ends with `.memo`. Keep it wherever you like. In the Android app and in Safari you can also press **Share** to send it right away.

</Steps>

You make the card once. All later backups use it, and **Show the key card** brings it up again.

::: warning Keep the card apart
Not only on this device: if you lose it, the card is lost with it. And not next to the backups: whoever has both can read your notes. Without the card nobody can open an encrypted backup, and nobody can make a new card for it.
:::

### Opening an encrypted backup

[Import](#importing) it like any other file. If this device does not know the card yet, Memo says which one is needed. You can:

- scan the card with the camera
- choose a file: a picture or a photo of the card, or a text file with its code. On a computer, you can also drop it on the window or paste it
- type the code, if nothing else works: press **I can only type the code**

### Changing the card

**Use a different card** takes one you already have, for example from your other device: one card can open the backups from all of them. **Make a new card** is for when someone else may have seen the old one.

::: danger Old backups need the old card
The new card does not open the backups made before. That is why Memo asks you to type the number of the current card first. Print the old card before you agree, and keep it for as long as you keep those backups.
:::

Memo keeps the cards you used before under **Previous cards**, where you can print them again, but only on this device. If you have not made any backup with a card yet, it is replaced without questions.

If you lose the printed card but Memo still works, nothing is lost: choose **Show the key card** and print it again.

## Exporting notes

To take out one note, open it and choose **Export** in the <span class="icon i-ellipsis-vertical"></span> menu at the top. A note without attachments becomes a single `.md` file. With attachments you get a ZIP with the files next to it. To export several, [select them](./organizing#several-notes-at-once) and choose **Export** in the <span class="icon i-ellipsis-vertical"></span> **More actions** menu.

## Importing

Press <span class="icon i-file-up"></span> **Import files** under **Backup** in the settings and choose one or more files. While you have no notes, the main screen offers it too.

| File | What becomes of it |
| --- | --- |
| A backup, or a ZIP or `.md` exported from Memo | The notes return as they were |
| An encrypted backup (`.memo`) | The same, once you show the key card |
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

Make a backup on the old device, send the ZIP to the new one and import it there. If you send it by e-mail or through a cloud, better make it an [encrypted](#encrypted-backup) one. This is a copy, not a connection: later changes on one device do not reach the other.

Do the same to change browsers, or to go from the browser to the Android app on the same phone.

## Sharing

**Share** is in the <span class="icon i-ellipsis-vertical"></span> menu of an open note, and in **More actions** for selected ones. On a phone it opens the usual sharing menu, so you can send the note by message or e-mail. Where there is no such menu, Memo copies the text to the clipboard. The text is Markdown, which many apps understand.

Attachments are included when the system can take them. If it cannot, Memo offers them with **Download files**, so you can attach them to your message yourself.

**Copy formatted** puts the note on the clipboard as formatted text, to paste into an e-mail or a document: headings, lists, tables and boxes for tasks. Where formatting is not accepted, as in messengers or Notepad, you get tidy plain text without Markdown marks. Photos and recordings are only named; **Download files** gets them.
