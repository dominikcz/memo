---
title: File format
order: 3
---

# File format

You do not need this page to use Memo. It is for the curious, and for those who want to open exported notes in other programs or prepare files for import.

## A note

An exported note is a Markdown file. The title is the first heading, and what Markdown has no way to express is kept in a block at the top, called front matter:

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
| `labels` | Labels; `tags` from other apps are read as well |
| `color` | Shade of the color; files from earlier versions, with a name here and `colorValue`, are read as well |
| `important` | The note has a star |
| `remind` | Date of the reminder, in local time |
| `type` | `note` or `todo` |
| `id`, `updated` | How Memo recognizes a note it already has |
| `created` | When the note was made |
| `archived` | The note was in the archive |
| `media` | Types of attached files, when their names do not tell |

All of them are optional when importing. Entries that Memo does not know stay in the note as a block of code, so nothing gets lost.

## A TODO list

Pictures and recordings come first, then the tasks:

```md
- [ ] ★ Submit the form [remind:2027-01-15 09:30]
  - [ ] Print it
- [x] Find the old passport [done:2027-01-10 18:05:12.000]
```

- `★` at the start marks an important task
- `[remind:…]` is the due date
- `[done:…]` is when the task was finished
- two spaces at the start of a line make a subtask

A file with a heading and nothing but tasks under it is imported as a TODO list without asking.

## The ZIP file

One `.md` file for each note, and a `media` folder with the attachments.
