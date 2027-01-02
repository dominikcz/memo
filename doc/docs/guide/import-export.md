---
title: Import, export, and sharing
order: 7
---

# Import, export, and sharing

Back up all your notes and settings, export individual notes as Markdown, or share a note with someone else.

## Making a backup

Memo stores your notes locally and doesn’t sync them. Make regular backups and keep them somewhere other than the device you use for Memo.

<Steps>

1. **Open Settings**
   Select <span class="icon i-settings"></span> **Settings** and go to **Backup**.

2. **Select Make a full backup**
   Save the ZIP file and copy it to a safe location.

</Steps>

The ZIP file includes your settings and all active and archived notes, along with their labels, colors, dates, and attachments. It excludes notes in the trash. If Memo can’t read an attachment, it tells you which file it skipped. Check **Last backup** in **Settings** to see when you last backed up your notes.

## Encrypted backup

Anyone with a regular ZIP backup can read your notes. If you plan to store a backup in the cloud, email it to yourself, or leave it with a friend, use an encrypted backup instead.

To open an encrypted backup, you need the matching **key card**. Memo creates the card with a QR code so you don’t have to remember a password.

<Steps>

1. **Create a key card**
   In **Settings**, go to **Encrypted backup** and select <span class="icon i-key-round"></span> **Create a key card**. If you already have a card from another device, select **Use an existing card** instead.

2. **Store the card safely**
   Select <span class="icon i-printer"></span> **Print the card** and keep the printout with your important documents. If you don’t have a printer, use **Export** to save the card as a **Picture** or **Text**, or select **Copy** and paste the code into a password manager. Then select **I’ve stored it safely**.

3. **Select Save an encrypted backup**
   Memo saves a single `.memo` file. In the native Android app and Safari, you can also select **Share** to send it directly.

</Steps>

Memo uses the same card for future encrypted backups until you change it. Select **Show the key card** to view or print it again.

::: warning Keep the card separate from your device and backups
Anyone with both the card and the backup can read your notes. If you lose your device and your only copy of the card, you can’t recover the card or open those backups.
:::

### Opening an encrypted backup

[Import](#importing) the `.memo` file. If this device doesn’t already have the matching card, Memo shows the card number you need. Use one of these options:

- **Scan with the camera**: Hold the card’s QR code in front of the camera.
- **Choose a file with the card**: Select an image of the card or a text file containing its code. On a computer, you can also drag the file into the window or paste it.
- **Enter the code manually**: Type the code printed on the card. Letter case doesn’t matter.

### Changing the card

Select **Use a different card** to switch to a card you already have, such as one from another device. You can use one card across all your devices. If someone else may have seen the code, select **Make a new card**.

::: danger Old backups need the old card
The new card won’t open existing backups. Before you enter the current card number to confirm the change, select **Print the old card**. Keep it for as long as you keep those backups.
:::

Memo stores previously used cards under **Previous cards** on this device only. You can print them again there. If you haven’t used the current card for a backup yet, Memo replaces it without asking for confirmation.

## Exporting notes

Open a note and select <span class="icon i-ellipsis-vertical"></span> **More actions** > **Export**. For multiple notes, [select them](./organizing#selecting-multiple-notes) first, then use the same menu.

Memo exports a single note without attachments as a Markdown (`.md`) file. If you export multiple notes or a note with attachments, Memo saves the Markdown files and attachments in a ZIP file.

## Importing

In **Settings** under **Backup**, select <span class="icon i-file-up"></span> **Import files**, then select one or more files. If you don’t have any notes yet, you can also select **Or import a backup** on the main screen.

| File | What Memo imports |
| --- | --- |
| A ZIP backup or an export from Memo (`.zip` or `.md`) | Notes as they were when you exported them |
| An encrypted backup (`.memo`) | Notes from the backup once Memo has the matching key card |
| Other Markdown and text files | A note or a to-do list. Memo asks you to choose if it can’t tell. |
| Images, audio, and video | A note with the file attached |

If the backup includes settings, select **Restore settings** or **Notes only**. Either way, Memo keeps your existing notes, colors, and labels.

<div class="shots">
<figure>
<Image src="/screenshots/guide/import-light.png" dark="/screenshots/guide/import-dark.png" alt="Memo asking whether each file should become a note or a list" />
<figcaption>Choose a note type for each file or for all files at once</figcaption>
</figure>
</div>

Select a Markdown file and its images together to restore the images in their original positions.

### Importing the same note twice

Memo doesn’t overwrite existing notes:

- If the note is unchanged, Memo skips it.
- If the note is in the trash, Memo restores it.
- If the note has changed since you exported it, Memo adds the imported version as a separate note with “(copy)” in the title.

## Moving to another device

1. Make a backup on the old device. Use an [encrypted backup](#encrypted-backup) if you plan to transfer it by email or cloud storage.
2. Transfer the ZIP or `.memo` file to the new device. For a `.memo` file, have the matching key card ready. Keep it separate from the backup.
3. Import the file on the new device. If Memo asks for the card, scan it, select the card file, or enter its code.

Use the same steps to switch browsers or move from a browser to the native Android app on the same phone. Importing creates a copy. Later changes won’t sync between devices or apps.

## Sharing

Open a note or select several notes, then select <span class="icon i-ellipsis-vertical"></span> **More actions** > **Share**. Use your device’s sharing menu to send the notes by message or email. If the menu isn’t available, Memo copies the text to the clipboard as Markdown.

Memo includes attachments when your device supports sharing files. Otherwise, select **Download file** or **Download files** and attach them to your message yourself.

Select **Copy formatted** to paste headings, lists, tables, and task checkboxes into an email or document. Apps that don’t support formatting, such as Notepad, get plain text without Markdown syntax. Memo copies only the names of photos and recordings. Download those files separately.
