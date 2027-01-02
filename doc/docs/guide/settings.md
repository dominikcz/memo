---
title: Settings
order: 9
---

# Settings

Select <span class="icon i-settings"></span> **Settings** in the top right corner of the main screen. Changes take effect immediately. Most settings include a preview. To find a specific setting, type a keyword in **Filter**.

<div class="shots wide">
<figure>
<Image src="/screenshots/guide/settings-light.png" dark="/screenshots/guide/settings-dark.png" alt="The settings with previews of the color scheme and accent color" />
</figure>
</div>

## Main screen

| Setting | What you can choose |
| --- | --- |
| **App language** | English, Czech, French, German, Polish, or Ukrainian. See [Language](#language). |
| **Dictation language** | **Same as the app** or one of about 50 languages |
| **Color scheme** | **Light**, **Dark**, or **System** to match your device |
| **Accent color** | Eight preset colors or a custom color. Memo adjusts the shade to keep text readable. |
| **Layout** | **List** for one column or **Grid** for cards side by side |
| **Sort order** | **Recently created**, **Recently updated**, **Important first**, or **Nearest due date**. Memo breaks ties by showing newer notes first. |
| **Default view** | The view Memo opens at startup |

### Language

Memo uses your browser or phone language if it’s supported. Otherwise, it uses English. Changing **App language** updates the interface, date formats, and label order immediately. It doesn’t translate your notes. You can switch between English and Polish at the top of this documentation page.

If you can’t read the current language, select the gear in the top right corner. The first setting lists each language by its native name.

::: tip Found a mistake in a translation?
Please [report it on GitHub](https://github.com/dominikcz/memo/issues){target="_blank" rel="noopener"}. Include the language, the current wording, and your suggested correction. Native speakers haven’t reviewed most translations yet.
:::

## Note appearance

| Setting | What you can choose |
| --- | --- |
| **Font** | **Sans-serif**, **Serif**, or **Monospace** throughout the app |
| **Font size** | 12 to 40 pixels for note text on cards and in the editor |
| **Number of labels on a card** | How many labels to display before showing a count such as “+2” for the rest. Set this to 0 to hide labels. |
| **Media in notes**, **Media in to-do lists** | Whether to show photos, videos, and audio recordings on each type of card |
| **Date and time** | **System default**, **Long**, **Short**, **Relative** (such as “3 days ago”), **ISO**, or **Custom** |
| **Note color** | **Marker only**, **Card tinted with the color**, or **Card filled with the color** |

::: details Writing your own date pattern

Select **Custom** and enter a **Pattern** using the codes below. The examples use Tuesday, January 5, 2027, at 9:30. Day and month names follow the app language.

| Code | Result |
| --- | --- |
| `d`, `dd` | 5, 05 |
| `ddd`, `dddd` | Tue, Tuesday |
| `M`, `MM`, `MMM`, `MMMM` | 1, 01, Jan, January |
| `yy`, `yyyy` | 27, 2027 |
| `H`, `HH`, `mm` | 9, 09, 30 |
| `'text'` | The text itself |

For example, `dddd, d MMMM 'at' H:mm` displays “Tuesday, 5 January at 9:30”.

:::

## Labels and colors

Add, rename, merge, or delete labels and edit the note color palette. See [Managing labels and colors](./organizing#managing-labels-and-colors).

## Completed tasks in to-do lists

- **Order of done tasks**: Keep completed tasks in place or move them to the end in list order or completion order.
- **Group done tasks**: Select **Group done tasks at the end** to put completed tasks in a collapsed group. Expand **Done** to review them. Completed subtasks stay with their parent task.

These settings affect only the editor. Cards on the main screen show a count of completed tasks. Try checking off a task in the preview to see how the settings work.

## Reminders

Under **Notifications**, select **Show due date reminders** to receive a notification when a note or task is due. Allow notifications for the Memo site in your browser or for the native Android app in your phone’s settings. Notifications are off by default and apply only to this device.

The native Android app can notify you even when it’s closed. The web version must be running, even if you installed it from your browser. If your phone pauses it in the background, you’ll see missed reminders when you return. Select a notification to open the note.

Select **Show a warning when you set a due date with notifications off** to have Memo offer to turn on notifications. Selecting **Don't ask again** in that message clears the checkbox. Select it again to restore the warning.

## Backup

Save your active notes, archived notes, and settings as a ZIP file or an encrypted `.memo` file. Use **Import files** to restore a backup. See [Import, export, and sharing](./import-export).

## Deleting

- **Use the trash** lets you restore deleted notes. **Delete immediately** skips the trash.
- **Empty the trash automatically** lets you choose **Never** or specify how many days each note stays in the trash.
- **Empty the trash** permanently deletes all notes in the trash now.

If a settings change would delete notes immediately, Memo shows the number of affected notes and asks for confirmation. When you delete notes manually, you have 10 seconds to select **Undo**. You can’t undo automatic trash cleanup.

## Help

Select **Open the documentation** to open this guide in a new tab. You need an internet connection to read it.

The bottom of **Settings** shows Memo’s version number. Include it when reporting a problem. Select **Licenses** to see the terms for using, sharing, and modifying Memo and its libraries.
