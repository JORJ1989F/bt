# ChalkTab

Turns MIDI and Guitar Pro files into play-along videos: chords, scales, fretboards, piano and drums, drawn note by note in 99 styles.

Produced by Jack Orville Rose Jr

## Put it online with GitHub Pages

1. Upload everything in this folder to the top level of a GitHub repository. Keep the `samples` and `examples` folders.
2. In the repository, open **Settings > Pages**.
3. Under **Build and deployment**, choose **Deploy from a branch**, then branch **main** and folder **/ (root)**, and press **Save**.
4. After a minute or two the page is live at `https://YOUR-NAME.github.io/YOUR-REPO/`.

It also works offline: open `index.html` in Chrome or Edge.

## What it opens

- MIDI: `.mid` `.midi` `.kar`
- Guitar Pro: `.gp3` `.gp4` `.gp5` `.gpx` `.gp`
- Whole folders and `.zip` packs. MP3s with the same name are paired with their song, and a `Song Sheet.txt` supplies the exact chords.

Everything stays on your computer. Nothing is uploaded.

## Using it

- **Music**: title, key, chords, which part is the lead or the bass, and which section to film.
- **Style**: 99 looks based on the Lemo-Opuscar styles.
- **Diagrams**: choose what is on screen. Press **Arrange diagrams** to drag and resize.
- **Sound**: play your own MP3 (polished or untouched), or build the music from the MIDI with real instrument samples. The "make it sound real" settings come from EasyMix Studio. You can also load your own `.sf2` SoundFont.
- **Export**: MP4, H.264 video with AAC sound, one song or every ticked song.

MP4 export needs a current version of Chrome or Edge on a computer. Keep the tab in front while it exports.

## Changing the code

The readable source is in `src`. After editing, run `npm install`, then `npm run build`. New looks are added in `src/themes.js`, with their backgrounds in `src/motifs.js`.

See `CREDITS.md` for the libraries and recordings used.
