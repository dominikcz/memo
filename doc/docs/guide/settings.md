---
title: Settings
order: 9
---

# Settings

Press <span class="icon i-settings"></span> **Settings** in the top right corner of the main screen. Changes apply at once, and most settings show a preview of what they do. If you know what you are looking for, type it into **Filter**.

<div class="shots wide">
<figure>
<Image src="/screenshots/guide/settings-light.png" dark="/screenshots/guide/settings-dark.png" alt="The settings with previews of the color scheme and accent color" />
</figure>
</div>

## Main screen

| Setting | What you can choose |
| --- | --- |
| **App language** | English, Czech, French, German, Polish or Ukrainian; see [below](#language) |
| **Dictation language** | The one you speak when you dictate: same as the app, or any of some fifty |
| **Color scheme** | Light, dark, or the same as your device |
| **Accent color** | Eight ready colors or your own; Memo adjusts the shade so that text stays readable |
| **Layout** | One column or a grid |
| **Sort order** | Recently created, recently updated, important first, or nearest due date; what is equal goes from the newest |
| **Default view** | What you see when Memo opens |

### Language

Memo starts in the language of your browser, or in English when it does not speak that one. A change shows at once and applies to the whole app, with its dates and the order of labels. Your notes are left as you wrote them. This documentation is in English and Polish; switch at the top of the page.

If you ended up in a language you cannot read, open the settings with the gear in the top right corner: the language is the first setting, and each is listed by its own name.

::: tip Found a mistake in a translation?
Please [report it on GitHub](https://github.com/dominikcz/memo/issues){target="_blank" rel="noopener"}: the language, the text as you see it and how it should read. Most of the translations have not been checked by native speakers yet, so every report helps.
:::

## Note appearance

| Setting | What you can choose |
| --- | --- |
| **Font** | Sans-serif, serif or monospace, for the whole app |
| **Font size** | From 12 to 40 pixels, for the text of notes |
| **Number of labels on a card** | How many to show before the rest becomes "+2" |
| **Media in notes**, **Media in TODO lists** | Whether cards show photos, videos and recordings |
| **Date and time** | Several ways of writing dates, from "3 days ago" to your own pattern |
| **Note color** | A small marker, a tinted card or a card filled with the color |

::: details Writing your own date pattern

Choose **Custom** and build the pattern from these pieces. The example is Tuesday, January 5, 2027, 9:30. Names of days and months are in the language of the app.

| Piece | Result |
| --- | --- |
| `d`, `dd` | 5, 05 |
| `ddd`, `dddd` | Tue, Tuesday |
| `M`, `MM`, `MMM`, `MMMM` | 1, 01, Jan, January |
| `yy`, `yyyy` | 27, 2027 |
| `H`, `HH`, `mm` | 9, 09, 30 |
| `'text'` | The text itself |

So `dddd, d MMMM 'at' H:mm` gives "Tuesday, 5 January at 9:30".

:::

## Labels and colors

Add, rename, merge and delete labels, and edit the colors for notes. See [Tidying up labels and colors](./organizing#tidying-up-labels-and-colors).

## Done tasks in TODO lists

- **Order of done tasks:** leave them in place, move them to the end in the order of the list, or move them to the end in the order you finished them.
- **Group done tasks:** fold them into a closed list at the end, which you open when you want to look back.

These are about the editor; cards on the main screen only count done tasks.

The preview is a working list. Check something off and see what happens.

## Reminders

**Remind me about due dates** shows a notification of your system when a note or a task becomes due. Your browser or phone asks for permission first. It is off until you tick it, and it applies to this device only.

The Android app does this also when it is closed. The web version can do it only while it is running, and a phone may put it to sleep in the background; what you missed is shown when you open Memo again. Tap a notification to open its note.

While notifications are off, **When I set a due date, tell me that notifications are off** decides whether Memo mentions it. **Don't ask again** in that message unticks this box; tick it to be told again.

## Backup

Save everything to one file, encrypted if you like, or import files. See [Import, export and sharing](./import-export).

## Deleting

- **Use the trash** or **Delete immediately:** whether deleted notes can be restored.
- **Empty the trash automatically:** never, or after a number of days.
- **Empty the trash:** removes everything in it.

If a change would delete notes right away, Memo tells you how many and asks first. Like any deletion, it can be undone for ten seconds.

## Help

**Open the documentation** brings you to these pages, in a new tab. Unlike your notes, they are not available offline.

The number at the very end is the version of Memo. It helps when you report a problem. **Licenses**, next to it, shows the terms on which you can use, share and change Memo, and the libraries it is made with.
