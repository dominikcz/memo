---
title: File format
order: 3
---

# File format

Use these examples to open exported notes in other apps or prepare files to import into Memo.

## A note

Memo exports a note as a Markdown file. The first heading is the title. A block at the top, called *front matter*, stores details such as labels, colors, and reminders:

```md
---
labels: ["Travel","Family"]
color: "#30a46c"
important: true
remind: "2027-01-15 09:30"
type: note
id: "5f0c8a52-7d0e-4c55-9d0b-0a7f5b8f3e11"
created: 2027-01-10T17:00:00.000Z
updated: 2027-01-11T08:30:00.000Z
---

# Weekend at the lake

![The lake](media/lake.png)

The cabin is booked from **Friday**.
```

| Entry | Meaning |
| --- | --- |
| `labels` | The note’s labels. Memo also accepts `tags` from other apps. |
| `color` | The note’s hex color code. Memo also reads older files that use a color name here and a separate `colorValue` field. |
| `important` | Whether the note is starred |
| `remind` | The reminder’s date and time in local time |
| `type` | `note` or `todo` |
| `id`, `updated` | The note ID and last update time, which Memo uses to recognize existing notes |
| `created` | When you created the note |
| `archived` | Whether the note was archived |
| `media` | Attachment types when Memo can’t determine them from filenames |

All fields are optional on import. Memo preserves unrecognized entries in a code block in the note.

## A to-do list

Photos and recordings appear before the tasks. Here’s an example of the task format:

```md
- [ ] ★ Submit the form [remind:2027-01-15 09:30]
  - [ ] Print it
- [x] Find the old passport [done:2027-01-10 18:05:12.000]
```

- `★` at the start of the task text marks an important task.
- `[remind:…]` sets the due date and time.
- `[done:…]` records when you completed the task.
- Two spaces at the start of a line indent a subtask.

If a file contains a heading followed only by tasks, Memo automatically imports it as a to-do list.

## The ZIP file

A ZIP export contains one `.md` file per note and a `media` folder for attachments.
