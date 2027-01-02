---
title: Troubleshooting
description: What to do when notes are missing, a new version doesn’t show up, or reminders, dictation, and recordings don’t work.
order: 3
---

# Troubleshooting

## My notes are gone

First, check whether your notes are hidden or stored somewhere else:

- Clear the search field and select **All** to clear the label filter.
- Check the **Notes**, **Archived**, and **Deleted** views.
- Use the same browser, profile, and site address as before. On computers and Android, the installed web app usually shares notes with the browser profile you installed it from.
- Check whether you used the native Android app or the web version. They store notes separately.
- On iPhone and iPad, the installed web app starts empty. Notes you wrote in Safari stay in Safari.

If you cleared site data, uninstalled the native Android app, or deleted the installed web app on iPhone or iPad, Memo can’t recover the affected notes. Import a [backup](/guide/import-export#making-a-backup) if you have one.

## A new version does not show up

The native Android app updates only when you install a newer version. For the web version, follow these steps:

1. When Memo displays **A new version of Memo is ready**, select **Reload**.
2. If there’s no message, check the version number at the bottom of **Settings**.
3. If you still see the old version, close every Memo tab and window, then reopen Memo. Reloading a single tab or clearing the cache won’t help.

::: danger Don’t clear site data
Clearing site data deletes the notes stored in that browser.
:::

## Notes from my computer are not on my phone

Memo doesn’t sync across devices. [Transfer a backup](/guide/import-export#moving-to-another-device) to your phone and import it there. For an encrypted `.memo` backup, you’ll also need the matching key card.

## It says "Not saved"

Keep the note open and copy its text somewhere safe. Your device may be out of storage. Free up some space, then press <kbd>Ctrl</kbd> + <kbd>S</kbd> to try saving again. On a Mac, press <kbd>Cmd</kbd> + <kbd>S</kbd>.

## A photo or recording is missing

- If you see **Restore file access**, select it and allow access. Your browser may ask again after a restart.
- If Memo can’t read the file, someone may have moved, renamed, or deleted it. Restore the original file with its original name and location, or attach it again.

Learn how Memo handles [linked files and copies](/guide/media#linked-files-and-copies).

## Dictation does not work

- **“This browser can’t recognize speech.”** Some browsers, including Firefox on Android, don’t support dictation. Try your device’s built-in tools:
  - On a phone or tablet, tap in the note, then tap the microphone on the keyboard.
  - On Windows, place the cursor in the note and press <kbd>Windows</kbd> + <kbd>H</kbd>.

  You can also try another browser, such as Chrome. Browsers store notes separately, so you’ll need to [transfer your notes](/guide/import-export#moving-to-another-device).
- **“Your browser’s speech service isn’t available.”** Check your internet connection. Some versions of Microsoft Edge have this issue. On a computer, try Chrome or Firefox.
- **“Your phone’s speech service isn’t available.”** Check your internet connection and try again. If your phone has no speech service that apps can use, try the keyboard microphone or install a speech recognition app.
- **Memo offers to download a language model.** Select **Download** to use speech recognition on your device. Wait for the download to finish before trying again.
- **“Access to the microphone was denied”**: Check microphone permissions for your version of Memo. See [Recording does not start](#recording-does-not-start).
- **“Your phone’s speech service can’t use the microphone.”** Android’s speech service needs its own microphone permission, even if recording works. In your phone’s settings, open the app permissions for **Speech Recognition and Synthesis from Google** (**Google** on Android 11 or earlier) and allow microphone access.
- **Memo gets the words wrong.** Select the language you’re speaking in the dictation panel or change **Dictation language** in [Settings](/guide/settings#language).

## Recording does not start

Check the error message. If Memo can’t find a microphone or camera, check that it’s connected. If it’s busy, end any video calls and close other apps using it. Then select **Try again**.

If access is blocked, check the permissions for your version of Memo:

- **Native Android app:** In your phone’s settings, open Memo’s app permissions and allow access to the microphone or camera.
- **Browser:** Select the icon at the start of the address bar and allow the Memo site to use the microphone or camera. Check that your device’s privacy settings also allow the browser to use it.
- **Installed web app:** Check the web app’s permissions on your device. If it shares site settings with your browser, open Memo in the browser you installed it from and check the site permissions there.

Return to Memo and select **Try again**.

## I see a blank screen when leaving the app

If you used **Add app to Home screen** in Firefox on Android, you may see a blank screen after selecting **Back**. Select **Back** again. Your notes are safe. Firefox fixed [this issue](https://bugzilla.mozilla.org/show_bug.cgi?id=2079243){target="_blank" rel="noopener"} in version 164.

Until you update Firefox, use **Add to Home screen** instead. This shortcut opens Memo in Firefox with the address bar visible. Both options use the same notes.

## The Firefox shortcut opens different notes

If you also installed Memo from Chrome, Firefox may ask whether to open the link in the app. Doing so opens the web app installed from Chrome, which shows your Chrome notes. Stay in Firefox or turn off **Open links in apps** in Firefox settings.

## A file was not imported

Memo imports Markdown, plain text, images, audio, video, and ZIP files containing those formats. For encrypted `.memo` backups, use the matching key card. Memo doesn’t import PDF or Word documents. Copy the text into a note instead.

## Memo did not remind me

- **Check the setting.** Select **Show due date reminders** in [Settings](/guide/settings#reminders). Look for the **Notifications are on** confirmation.
- **Check permissions.** For the native Android app, allow notifications for Memo in your phone’s settings. For the web version, allow notifications for the Memo site and make sure your device allows notifications from the browser or installed web app.
- **Keep the web version running.** It can’t notify you when it’s closed, even if you installed it from your browser. If your phone pauses it in the background, you’ll see missed reminders when you return.
- **Reopen the native Android app after a force stop.** If you force the app to stop in your phone’s settings, Android cancels its reminders until you open Memo again.

For critical reminders, set an alarm too.

## I found a translation error

Native speakers haven’t reviewed most translations yet. Please report errors on [GitHub](https://github.com/dominikcz/memo/issues){target="_blank" rel="noopener"}. Include the language, the current wording, and your suggested correction. You can change the app language in [Settings](/guide/settings#language) at any time.

## Something else

Describe the problem on [GitHub](https://github.com/dominikcz/memo/issues){target="_blank" rel="noopener"}. Tell us which browser you use or whether you use the native Android app. Include the Memo version number from the bottom of **Settings**.
