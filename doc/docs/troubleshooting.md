---
title: Troubleshooting
order: 3
---

# Troubleshooting

## My notes are gone

First check that they are not just out of sight:

- Is there something in the search box, or a label selected?
- Are you in the right view? Look in **Archived** and **Deleted** too.
- Is it the same browser, the same profile and the same address as before? Each has its own notes.

If the data of the site was cleared, the notes cannot be recovered from Memo. If you have a [backup](/guide/import-export#making-a-backup), import it.

## A new version does not show up

Memo tells you when a new version is ready: press **Reload** in the message. If there is no message and the version at the end of the settings is still the old one, close every tab and window of Memo, then open it again. Reloading the page is not enough, and clearing the cache does not help.

::: danger Do not clear the data of the site
That deletes your notes.
:::

## Notes from my computer are not on my phone

Memo does not synchronize. You can [copy them over](/guide/import-export#moving-to-another-device) with an export.

## It says "Not saved"

The browser could not store the note, for example because the device is out of space. Do not close the note yet: copy the text somewhere safe, free some space and press <kbd>Ctrl</kbd> + <kbd>S</kbd> to try again.

## A picture or recording does not show

- **There is a Restore file access button.** Press it and allow access. The browser may ask again after a restart.
- **Memo says it cannot read the file.** The original was moved, renamed or deleted. Put it back, or attach it again.

See [Linked files and copies](/guide/media#linked-files-and-copies) for the reason.

## Dictation does not work

- **"This browser cannot recognize speech."** The browser does not have this feature at all; Firefox on Android is one of them. You can still dictate with your device:
  - on a phone or tablet, tap in the note and then the microphone on the keyboard
  - on Windows, click in the note and press <kbd>Windows</kbd>+<kbd>H</kbd>

  Another browser, such as Chrome, may work too, but it does not have the notes you keep in this one. To take them there, see [Moving to another device](/guide/import-export#moving-to-another-device).
- **"The speech service of your browser cannot be reached."** Check your connection. If you use Microsoft Edge, the problem is most likely on its side: in some versions the speech service refuses to connect. Use Chrome or Firefox for dictating.
- **Memo offers to download a language model.** Accept, and speech will be recognized on your device from then on.
- **Access to the microphone was denied.** Allow it in the browser, usually with the icon next to the address, and check the privacy settings of your system.
- **It writes nonsense.** Dictation expects the language your browser is set to. Talking in another one confuses it.

## Recording does not start

Memo tells you what went wrong: no permission, no device, or a device used by another program. Close video calls and other apps that may be using the camera or the microphone, then try again.

## A file was not imported

Memo reads Markdown, text, pictures, sound, video and ZIP files with those inside. Documents such as PDF or Word are not supported; copy their text into a note instead.

## Memo did not remind me

It does not send notifications. Due dates are only shown in the app, in the **Reminders** view and on cards.

## Something else

Describe it on [GitHub](https://github.com/dominikcz/memo/issues){target="_blank" rel="noopener"}. Mention your browser and the version of Memo, which is at the very end of the settings.
