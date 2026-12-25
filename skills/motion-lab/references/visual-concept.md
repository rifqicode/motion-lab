# Visual concept

Decides what is on screen before any code is written.

**Input:** the script and timing in `~/.motion-lab/videos/<id>/script.md` and `~/.motion-lab/SOUL.md`.
**Output:** a "Konsep visual" section in the same file.

## Finding the concept

1. Find a **metaphor** that comes from the topic itself: an everyday object, place, or event that works in a similar way. Example: a unique index as a filing cabinet of email cards.
2. Check that the metaphor is still technically correct. List simplifications under "Perlu dicek".
3. Read "Konsep visual" of the 3 most recent videos in `~/.motion-lab/videos/`. Do not repeat their metaphor or screen layouts. Use labeled boxes connected by arrows only when that is truly the clearest option.
4. Choose one main object for the viewer to follow, and decide what connects each scene to the next.
5. Fit the main motion of each scene within its time under "Timing". Simplify the motion if it does not fit; the recording does not change.
6. Vary the layout between scenes, such as a close-up, a wide view, or a camera that follows an object.

**Fixed:** the background, font, and base colors of the theme in `SOUL.md`.
**Free:** layout, objects, metaphor, camera, and animation, as long as they suit the theme.

**The presenter** appears only in the first and last scene. Its pose, position, and actions are free. Only the `doodle` theme has one for now.

## Format

Draw every scene as a text diagram, at most 3 side by side, with the main motion written below it. A scene that changes a lot may be drawn more than once.

````markdown
## Konsep visual

**Metafora:** ruang arsip kartu email. Email = kartu, page = lembar, unique index = lemari arsip.

```text
4. Table membesar        6. INSERT email baru
+----------------------+ +----------------------+
| Dibaca: 1, 2, 3 ...  | |      [ A - Z ]       |
| [budi@ ?]            | |       /              |
|  # # # # # # # #     | |   [A-M]     (redup)  |
|  # # # # # # # #     | |  +- Laci leaf ----+  |
|  # # # # # # # #     | |  | ani@ [budi@]   |  |
| "Dibaca satu-satu"   | | "Boleh masuk"        |
+----------------------+ +----------------------+
Kamera mundur, lembar    Kamera ikut kartu turun,
bertambah banyak         laci terbuka, kartu masuk
```

- **Presenter:** muncul di scene 1 dan 9
- **Warna:** merah hanya untuk duplikat, hijau untuk jalur yang dipilih
- **Bedanya dari video terakhir:** tidak ada kotak komponen berjajar, kamera ikut bergerak
````

The diagrams settle the layout, objects, and order of motion. Detailed shapes and smoothness only show after coding.

Show the visual concept, the timing, and any new "Perlu dicek" items, then **stop and wait for the user's review**. Do not write code before the concept is approved.
