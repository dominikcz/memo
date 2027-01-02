---
title: Photos, recordings, and dictation
description: Attach photos, audio, and video to a note, record them in Memo, or dictate text instead of typing.
order: 4
---

# Photos, recordings, and dictation

Every note and to-do list has these buttons:

| Button | What it does |
| --- | --- |
| <span class="icon i-image-plus"></span> **Add photo** | Attaches a picture from your device |
| <span class="icon i-music"></span> **Add audio** | Attaches an audio file |
| <span class="icon i-video"></span> **Add video** | Attaches a video file |
| <span class="icon i-circle-dot"></span> **Record** | Lets you record audio, record video, or take a photo |
| <span class="icon i-mic"></span> **Dictate** | Types what you say |

You can also paste an image or drag one from another window.

In a note, images appear at the cursor and recordings appear in a player at the end of the text. In a list, all media appear above the tasks. To remove a recording, select **×** next to its name. Select **Undo** to restore it.

On the main screen, you can browse photos and play recordings directly on a note’s card.

## Recording

<div class="shots">
<figure>
<Image src="/screenshots/guide/recording-light.png" dark="/screenshots/guide/recording-dark.png" alt="Audio recorder with elapsed time and a microphone level meter" />
<figcaption>The microphone level changes as you speak</figcaption>
</figure>
<figure>
<Image src="/screenshots/guide/dictation-light.png" dark="/screenshots/guide/dictation-dark.png" alt="Dictation showing the words it hears" />
<figcaption>The dictation panel shows what Memo hears</figcaption>
</figure>
</div>

<Steps>

1. **Select Record**
   Select **Audio**, **Video**, or **Photo**. If prompted, allow access to the microphone or camera for the Memo site in your browser or for Memo itself in the native Android app.

2. **Check the microphone or camera**
   Speak and watch the microphone level. If the bar moves, the microphone is picking up sound. If your device has multiple cameras, select **Switch camera** to change cameras.

3. **Record audio or video, or take a photo**
   Select **Start recording**, then **Stop and add** to attach the recording. Select **Discard** to delete it instead. For a photo, select **Take photo**.

</Steps>

Pressing <kbd>Esc</kbd> or selecting **Back** won’t interrupt a recording.

## Dictation

Select <span class="icon i-mic"></span> **Dictate** and start speaking. The panel at the bottom shows **Listening…** and the words Memo hears. Memo inserts the text at the cursor or in the current task. Select **Stop** when you’re done. After a long pause, dictation may stop automatically. If it does, you’ll see **Dictation ended**.

Check the language in the dictation panel. You can change it even while dictating. Memo saves your choice as **Dictation language** in [Settings](./settings#language).

::: info Where does my voice go?
When speech recognition runs on your device, the audio stays there. Otherwise, your browser or the native Android app’s speech service may send audio to an online provider. Memo asks for permission before you first use online recognition.
:::

If your browser or phone doesn’t support speech recognition, **Dictate** shows a message. On a phone, try the microphone on the keyboard instead. For other problems, see [Dictation does not work](/troubleshooting#dictation-does-not-work).

## Linked files and copies

In Chrome and Edge, Memo usually **links** to files you select instead of copying them. This saves space, but if you move, rename, or delete the original file, Memo can’t open it.

In other browsers and the native Android app, Memo keeps a **copy**. Memo also copies anything you record, paste, drag in, or import.

::: tip Asked to restore access?
After a restart, your browser may ask for permission to read a linked file again. Select **Restore file access** and confirm.
:::
