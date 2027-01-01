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
- Do you have both the Android app and Memo in the browser? They do not share notes.
- Did you install Memo from Safari on an iPhone? It starts empty; what you wrote before is still in Safari.

If the data of the site was cleared, or the app was uninstalled, the notes cannot be recovered from Memo. If you have a [backup](/guide/import-export#making-a-backup), import it.

## A new version does not show up

This is about the web version; the Android app changes only when you install a newer one.

Memo tells you when a new version is ready: press **Reload** in the message. If there is no message and the version at the end of the settings is still the old one, close every tab and window of Memo, then open it again. Reloading the page is not enough, and clearing the cache does not help.

::: danger Do not clear the data of the site
That deletes your notes.
:::

## Notes from my computer are not on my phone

Memo does not synchronize. You can [copy them over](/guide/import-export#moving-to-another-device) with an export.

## It says "Not saved"

Memo could not store the note, for example because the device is out of space. Do not close the note yet: copy the text somewhere safe, free some space and press <kbd>Ctrl</kbd> + <kbd>S</kbd> to try again.

## A picture or recording does not show

- **There is a Restore file access button.** Press it and allow access. The browser may ask again after a restart.
- **Memo says it cannot read the file.** The original was moved, renamed or deleted. Put it back, or attach it again.

See [Linked files and copies](/guide/media#linked-files-and-copies) for the reason.

## Dictation does not work

- **"This browser cannot recognize speech".** The browser does not have this feature at all; Firefox on Android is one of them. You can still dictate with your device:
  - on a phone or tablet, tap in the note and then the microphone on the keyboard
  - on Windows, click in the note and press <kbd>Windows</kbd>+<kbd>H</kbd>

  Another browser, such as Chrome, may work too, but it does not have the notes you keep in this one. To take them there, see [Moving to another device](/guide/import-export#moving-to-another-device).
- **"The speech service of your browser cannot be reached".** Check your connection. If you use Microsoft Edge, the problem is most likely on its side: in some versions the speech service refuses to connect. Use Chrome or Firefox for dictating.
- **Memo offers to download a language model.** Accept, and speech will be recognized on your device from then on.
- **Access to the microphone was denied or is blocked.** Allow it in the browser, usually with the icon next to the address, and check the privacy settings of your system. On a phone, do what is described in [Recording does not start](#recording-does-not-start).
- **The speech service of your phone is not allowed to use the microphone.** Android recognizes speech with a separate app, and that app needs a permission of its own, even when recording works. Open the settings of the phone, go to the apps, find **Speech Recognition and Synthesis from Google** (on Android 11 and older, **Google**), open its permissions and allow the microphone.
- **It writes nonsense.** Dictation expects the language Memo is set to, and talking in another one confuses it. Pick yours in the dictation panel, or as the **Dictation language** in the [settings](/guide/settings#language).

## Recording does not start

Memo tells you what went wrong: no permission, no device, or a device used by another program. Close video calls and other apps that may be using the camera or the microphone, then press **Try again**.

If access is blocked, tap or click the icon at the start of the address bar, change the permission for the camera or the microphone and press **Try again**. On a phone, the browser itself may lack the permission. It then refuses at once, without asking you, and there is nothing to change next to the address. Open the settings of the phone, go to the apps, find your browser, open its permissions and allow the camera and the microphone. Then go back to Memo and press **Try again**.

An app on your home screen has no address bar: open Memo in the same browser and do it there.

## A blank screen when leaving the app

An app added with **Add app to Home screen** in Firefox on Android may show an empty screen when you leave it with **Back**. Press **Back** once more. This is [a fault of Firefox](https://bugzilla.mozilla.org/show_bug.cgi?id=2079243){target="_blank" rel="noopener"}, fixed in version 164; nothing is lost.

Until you have it, you can use **Add to Home screen** instead, which opens Memo in the browser, with its address bar. Both use the same notes.

## The Firefox icon shows other notes

With Memo also installed from Chrome, Firefox may ask whether to open it in the app. Saying yes opens the Chrome app, which keeps its own notes. Choose to stay in Firefox, or turn **Open links in apps** off in the Firefox settings.

## A file was not imported

Memo reads Markdown, text, pictures, sound, video and ZIP files with those inside. Documents such as PDF or Word are not supported; copy their text into a note instead.

## Memo did not remind me

- **Are notifications on?** Tick **Remind me about due dates** in the [settings](/guide/settings#reminders). A notification appears right away to show that it works.
- **No notification appeared then.** Check that your system allows notifications from your browser, or from Memo if you use the Android app.
- **Memo was closed or asleep.** The web version can notify you only while it is running. A phone may stop it in the background; what you missed is shown when you open it again.
- **The Android app was forced to stop** in the settings of the phone. Android then drops its reminders until you open Memo again.

For something you must not miss, set an alarm as well.

## The text of the app is wrong or odd

Most of the translations have not been checked by native speakers yet. Please report a mistake on [GitHub](https://github.com/dominikcz/memo/issues){target="_blank" rel="noopener"}: the language, the text as you see it and how it should read. You can change the language in the [settings](/guide/settings#language) at any time.

## Something else

Describe it on [GitHub](https://github.com/dominikcz/memo/issues){target="_blank" rel="noopener"}. Mention your browser, or that it is the Android app, and the version of Memo, which is at the very end of the settings.
