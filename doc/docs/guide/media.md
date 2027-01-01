---
title: Photos, recordings and dictation
order: 4
---

# Photos, recordings and dictation

These buttons are in every note and list:

| Button | What it does |
| --- | --- |
| <span class="icon i-image-plus"></span> **Add photo** | Attaches a picture from your device |
| <span class="icon i-music"></span> **Add audio** | Attaches a sound file |
| <span class="icon i-video"></span> **Add video** | Attaches a video file |
| <span class="icon i-circle-dot"></span> **Record** | Records sound or video, or takes a photo, right now |
| <span class="icon i-mic"></span> **Dictate** | Types what you say |

You can also paste a picture, or drag it in from another window.

In a note, a picture appears where the cursor is, and a recording is added at the end of the text as a player. In a list, everything sits above the tasks. To remove a recording, press **×** next to its name; **Undo** brings it back. On the main screen you can flip through the media of a note and play a recording without opening it.

## Recording

<div class="shots">
<figure>
<Image src="/screenshots/guide/recording-light.png" dark="/screenshots/guide/recording-dark.png" alt="Recording sound, with the time and a level meter" />
<figcaption>Recording: the bar moves with your voice</figcaption>
</figure>
<figure>
<Image src="/screenshots/guide/dictation-light.png" dark="/screenshots/guide/dictation-dark.png" alt="Dictation showing the words it hears" />
<figcaption>Dictation: the panel shows what Memo hears</figcaption>
</figure>
</div>

<Steps>

1. **Press Record**
   The first time, your browser or phone asks for access to the microphone or the camera. Allow it.

2. **Choose Audio, Video or Photo**
   Say a word and watch the bar. If it moves, the microphone works. On a device with two cameras there is a button to switch between them.

3. **Start recording, then Stop and add**
   The recording lands in your note. **Discard** throws it away. For a photo, press **Take photo**.

</Steps>

Pressing <kbd>Esc</kbd> or going back by accident does not interrupt a recording.

## Dictation

Press <span class="icon i-mic"></span> **Dictate** and talk. A panel at the bottom shows that Memo is listening and what it hears; the text goes to where your cursor is, or into the current task. Press **Stop** when you are done. After a longer silence it may stop on its own, and Memo tells you when it does.

Speak the language Memo is set to. The panel shows which one it is, and you can pick another there, also in the middle of dictating. Memo remembers it as the **Dictation language** in the [settings](./settings#language).

::: info Where does my voice go?
That depends on the browser, or on the phone if you use the Android app. If it can recognize speech on the device, nothing leaves it. Otherwise the sound goes to its speech service, and Memo asks for your permission before the first time.
:::

Not every browser can recognize speech. Where it cannot, **Dictate** tells you so; on a phone, use the microphone on the keyboard instead. If you get another error, see [Dictation does not work](/troubleshooting#dictation-does-not-work).

## Linked files and copies

In Chrome and Edge, Memo usually **links** to the file you attach instead of copying it. That saves space, but it means the original has to stay where it is. Move or delete it and the note loses it.

In other browsers, in the Android app, and for everything you record, paste, drag in or import, Memo keeps its own copy.

::: tip Asked to restore access?
After a restart the browser may want your permission to read a linked file again. Press **Restore file access** and confirm.
:::
