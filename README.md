# ChalkTab

Turns MIDI and Guitar Pro files into play-along videos: chords, scales, guitar and bass tab, full fretboards, 88-key pianos and drums, drawn note by note in 102 styles. It also has a built-in library of 5,500 songs, progressions and guitar lessons.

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

## The library

Open the **Library** tab, pick a set, search it and press any title to play it. The band is written on your computer when you open an item, so the download stays small.

| Set | Items |
| --- | --- |
| Demo songs: all styles | 500 |
| Demo songs: neo-soul, smooth jazz, funk, Latin, reggae and ska, country and Americana, Celtic, synthwave and electronic, hard rock and metal, cinematic and calm | 50 each |
| Andalusian cadences and songs | 500 |
| Blues, bluegrass and jazz progressions | 500 each |
| Christmas songs (41 public domain carols in many styles) | 500 |
| Lessons: scales, melodic patterns, intervals and chords | 500 each |

**Export all** saves a whole set into a folder you choose. Choose the same folder again later and it carries on where it stopped.

**Transpose every song** in the Library moves all the songs and progressions by any number of half steps, or puts every one in the same key. One song can be moved on its own in the **Music** tab.

## Song builder

Press **Song builder** to lay out your own chord progressions on a timeline. Drag chords to move them, drag an edge to change the length, choose the band style, and decide who plays in each section. The board and the video follow along. There are ready-made progressions to start from, and **Copy to the song builder** in the Music tab turns any song into one you can edit.

Your songs are saved in the browser you made them in. Use **Save project** to keep a copy or move them to another computer, and **Save as MIDI** to open them in other music software.

## Using it

- **Polished look**: switches between hand drawn and clean typeset boards.
- **Music**: title, key, chords, which part is the lead or the bass, and which section to film.
- **Style**: 102 looks: 99 based on the Lemo-Opuscar styles and 3 polished ones.
- **Diagrams**: choose the instruments, and press **Edit** beside any diagram to change its title, text size, dots, fret range, octaves, color, size and place. Add your own text, and set colors and text size for the whole board. **Arrange diagrams** lets you drag and resize.
- **Sound**: play your own MP3 (polished or untouched), or build the music from the MIDI with real instrument samples. The "make it sound real" settings come from EasyMix Studio. You can also load your own `.sf2` SoundFont.
- **Export**: MP4, H.264 video with AAC sound. By default each video is kept to about 5 minutes of export time by timing your computer and choosing the best size that fits, never below 1280 x 720. Very long songs can take longer.
- **Reset all**: clears your settings, arrangements and song list. Songs from the song builder are kept.

MP4 export needs a current version of Chrome or Edge on a computer. Keep the tab in front while it exports.

## Changing the code

The readable source is in `src`. After editing, run `npm install`, then `npm run build`. New looks are added in `src/themes.js`, with their backgrounds in `src/motifs.js`.

See `CREDITS.md` for the libraries and recordings used.
