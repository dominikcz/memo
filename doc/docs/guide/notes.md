---
title: Notes
order: 2
---

# Notes

A note is free-form: a thought, a recipe, minutes of a meeting. What you see while writing is what you get.

<div class="shots wide">
<figure>
<Image src="/screenshots/guide/note-light.png" dark="/screenshots/guide/note-dark.png" alt="A recipe with a table, a numbered list and two tasks" />
</figure>
</div>

## Formatting

Select some text and press a button, or press it first and then type. Buttons that make no sense where the cursor is are grayed out, but they never move.

| Button | What it does |
| --- | --- |
| <span class="icon i-bold"></span> <span class="icon i-italic"></span> | Bold and italic |
| <span class="icon i-heading-1"></span> <span class="icon i-heading-2"></span> | Large and smaller heading |
| <span class="icon i-list"></span> <span class="icon i-list-ordered"></span> <span class="icon i-list-todo"></span> | Bulleted, numbered and task list |
| <span class="icon i-indent-decrease"></span> <span class="icon i-indent-increase"></span> | Move a list item out or in |
| <span class="icon i-undo-2"></span> <span class="icon i-redo-2"></span> | Undo and redo |

## Formatting as you type

If you know a little Markdown, you can keep your hands on the keyboard. Type these at the start of a line:

| Type | To get |
| --- | --- |
| `#` and a space | A heading; `##` makes a smaller one |
| `-` and a space | A bulleted list |
| `1.` and a space | A numbered list |
| `[ ]` and a space | A task with a checkbox |
| `>` and a space | A quote |
| Three backticks and <kbd>Enter</kbd> | A block of code |

There are [keyboard shortcuts](/reference/shortcuts) as well.

## Tables

Press <span class="icon i-table"></span> **Insert table** to get a small table with a header row. With the cursor inside it, the buttons next to it wake up:

| Button | What it does |
| --- | --- |
| <span class="icon i-between-horizontal-end"></span> <span class="icon i-table-rows-split"></span> | Add a row, delete the current row |
| <span class="icon i-between-vertical-end"></span> <span class="icon i-table-columns-split"></span> | Add a column, delete the current column |
| <span class="icon i-grid-2x2-x"></span> | Delete the whole table |

## Tasks inside a note

A note can hold a few tasks between paragraphs. Put the cursor in one and use <span class="icon i-star"></span> **Important task** or <span class="icon i-bell"></span> **Task due date**, just like in a list.

When the tasks take over, turn the note into a list.

## Turning a note into a list, and back

Choose **TODO list** above the title. Every paragraph, heading, list item, table row and line of code becomes a task. Formatting is dropped; pictures and recordings move above the list.

Choose **Note** to go the other way: tasks become ordinary bullet points.

::: tip It is safe to try
**Undo change**, next to the two types, brings back the note exactly as it was, formatting included, even if you have already changed something in the list. Memo asks first when that would lose what you have written since. Switching back without changing anything does the same. This works until you leave the editor.
:::
