# cockcut

A free video editor that runs in your browser, with CapCut-style filters, transitions, animations and text.

cockcut is a fork of [OpenCut Classic](https://github.com/OpenCut-app/opencut-classic), the original OpenCut editor, which is archived upstream. It isn't affiliated with or endorsed by OpenCut or CapCut.

## AI

Auto captions run on your device, see [Captions](#captions). To use an AI service instead, and to unlock the rest, go to **Settings > AI** and pick one for each job: OpenAI, Groq, OpenRouter or any server with an OpenAI-compatible API.

- **Speech**: makes captions faster than your device can.
- **Narration**: reads your text out loud, instead of the voices that run on your device. Works with Groq or your own server.
- **Text**: translates captions, from the Captions tab.
- **Pictures**: colors, cuts out, restores or edits photos and makes new pictures, from the AI tab.

Keys are saved in the browser, and requests go straight from it to the service. Your own server has to allow requests from the site (CORS). It is all in `apps/web/src/ai`.

## Transitions

Open the Transitions tab, then click **+** on a transition to put it on the cut nearest the playhead, or drag it onto a cut. Click a transition on the timeline to change its length, replace it, apply it to every cut, or remove it.

There are 356, modelled on CapCut's, and they work between clips on any video track. They are in `apps/web/src/transitions`.

## Color

- **Filters**: 453 one-click looks, named and modelled after CapCut's. Click **+** to put one on the selected clips (or the one nearest the playhead), or drag it onto a clip. Drop it on an empty part of the timeline to get a layer that colors everything below it.
- **Adjust**, on the right when a video or photo is selected: sliders for light, color and detail, HSL, curves, color wheels and `.cube` LUT files. It can copy its colors to every clip.
- **Adjustment layers**, from the Adjustment tab: the same controls for everything below the layer.

It is all in `apps/web/src/color`; the filters are in `catalog`.

## Effects

The Effects tab has 664 of them, modelled on CapCut's: opening and closing, shakes and zooms, glitch, VHS and film, light leaks, sparkles, hearts, weather, fire, split screens, comics, frames, camera screens, holidays, horror and more. Hover over one to see it move.

Click **+** to add it as a layer at the playhead, which changes everything below it, or drag it onto a clip to change only that one. A clip can have several, one after the other. The sliders on the right change the strength, speed, size and color.

They are shaders in `apps/web/src/effects/looks/catalog`.

## Animations

The Animations tab has 251 ways for a clip to come in and 219 for it to go out, modelled on CapCut's. Click **+** to put one on the selected clips (or the one nearest the playhead), or drag it onto a clip. Click the strip at the start or end of a clip to change its length, replace it, apply it to every clip on the track, or remove it.

They are in `apps/web/src/clip-animations/catalog`, most of them built from the transitions.

## Text

The Text tab has five lists:

- **Templates**: 105 ready-made texts with their own fonts, styles and animations. Click **+** to add one at the playhead, or drag it onto the timeline, then type your own words.
- **Effects**: 157 styles (outlines, neon, gradients, metal, 3D, bubbles, curved text...).
- **In**, **Out** and **Loop**: 182, 100 and 105 animations modelled on CapCut's, including word-by-word captions.

Effects and animations go on the selected texts, or the one at the playhead; you can also drag them onto a text. To fine-tune one, use the Style and Animations tabs on the right.

They are in `apps/web/src/text-styles/catalog`.

## Captions

The Captions tab writes down what is said, with the time of every word.

- **Create**: finds out the language by itself (or pick one of 66), listens to everything or only the selected clips, and cuts the text into single words, short captions or whole lines. Paste a script and it is only matched to the voice. It also imports SRT, VTT, ASS and LRC files and exports SRT, VTT and TXT.
- **Styles**: 112 looks modelled on CapCut's, most of which follow the voice word by word. One click changes every caption, and so do the size and height sliders.
- **Edit**: a list that follows the playhead. Type to correct, **Enter** splits a caption and **Backspace** at its start joins it to the one before. It can also replace text, remove "uh" and "um" or the punctuation, and highlight words.

The speech model runs in the browser: 145, 300 or 760 MB, downloaded once. It is all in `apps/web/src/subtitles` and `apps/web/src/transcription`.

## Speed

Select a video or sound and open the Speed tab on the right.

- **Normal**: one speed for the whole clip, from 0.01x to 100x.
- **Curve**: 18 ready-made speed curves, the first six named after CapCut's (Montage, Hero, Bullet, Jump Cut, Flash In and Flash Out), or your own. Click the graph to add a point, drag to change it and double-click to remove it.
- **Change pitch**: turn it off to keep voices sounding the same at any speed, on a curve too.
- **Smooth slow motion**: makes the frames a slowed video doesn't have, by blending two or by following what moves (optical flow).
- **Play in reverse**: picture and sound. It writes a reversed copy to Media first, and turning it off brings the original back.

Clips that come right after stay attached. It is in `apps/web/src/speed`, `apps/web/src/retime` and `apps/web/src/services/frame-interpolation`.

## Audio

Select a video or sound and open the Audio tab on the right.

- **Volume shape**: fades (also as handles on the clip itself) and even loudness, which brings clips to the same level.
- **Voice changer**: more than 60 voices, places, devices and effects.
- **Clean up**: less noise, a clearer voice, one or both channels, and only the voice or only the music of a stereo song. That last one goes by what is in the middle, so it isn't as clean as AI separation.
- **Equalizer**: low, middle and high, with presets.
- **Beats**: marks them on the clip, and other clips snap to the marks.
- **Make room for voices**: writes volume keyframes that turn music down while somebody speaks.

The Sounds tab has 26 tracks and 120 sound effects that the app makes itself, a voice recorder that plays the video meanwhile, and text to speech in Portuguese, English, Spanish, French and Korean. The voice is [Supertonic 2](https://huggingface.co/Supertone/supertonic-2) (OpenRAIL-M licence), which runs in the browser after a 263 MB download.

It is in `apps/web/src/audio`, `apps/web/src/sounds` and `apps/web/src/narration`.

## Clip tools

In the bar above the timeline, or with a right click on a clip:

- **Crop**: cut off the edges, freely or in shapes such as 16:9, 9:16 and 1:1. Cutouts, masks, effects and exports all go by what is left.
- **Freeze frame**: stops the video at the playhead for three seconds, with the same look, and moves the rest of that track along. Stretch or shorten the frozen part like any photo.
- **Replace media**: another file in the same clip, which keeps its place, effects, adjustments, crop shape and speed. With a longer file, choose which part of it to use; with a shorter one the clip gets shorter.
- **Paste attributes** (Ctrl+Shift+V): copy a clip, select others, and choose what they get: adjustments, effects, animations, text style, masks, sound, crop, position or speed.

It is in `apps/web/src/crop`, `apps/web/src/clipboard` and `apps/web/src/timeline`.

## Stickers

The Stickers tab has four kinds, besides flags and shapes, and finds them in English and Portuguese. Point at a moving one to see it play.

- **Stickers**: 88 that the app draws itself, such as subscribe buttons, labels, arrows, comic words, hearts, confetti and bananas. Several come in English and Portuguese.
- **Animated**: 609 moving emojis by Google.
- **Emojis**: more than 1,600 in 3D by Microsoft.

People and hands come in five skin tones. In and out animations, effects and blending work on stickers as they do on clips, and the moving ones repeat for as long as they are on screen.

The drawn ones are in `apps/web/src/stickers/motion`: add one to its `catalog`. The emojis are in `apps/web/public/stickers`, with their [licences](apps/web/public/stickers/LICENSES.txt): [Fluent Emoji](https://github.com/microsoft/fluentui-emoji) (MIT), [Animated Noto Emoji](https://googlefonts.github.io/noto-emoji-animation/) (CC BY 4.0) and names from [emojibase](https://emojibase.dev) (MIT). [lottie-web](https://github.com/airbnb/lottie-web) (MIT) plays the animated ones.

## Cutout

Select a video or photo and open the Cutout tab on the right.

- **Remove background**: one model for people, fast enough for video, and one for anything, such as animals and things, which takes about two seconds per picture on a good graphics card.
- **Green screen**: finds the color by itself, or pick it on the preview.
- **Brush**: keep or erase parts by hand. On videos the strokes stay in place, they don't follow what moves.
- **Edges**: shrink, grow, feather, or keep the background instead.
- **Outline**: 14 styles, from solid and dashed to neon, sticker and torn paper.

Export as WebM with a transparent background to use the result elsewhere. The models run in the browser and are downloaded the first time: [MODNet](https://huggingface.co/Xenova/modnet) (Apache-2.0, 26 MB) and [BiRefNet lite](https://huggingface.co/studioludens/birefnet-lite-512) (MIT, 98 MB).

It is in `apps/web/src/cutout` and `apps/web/src/services/cutout`.

## Export

Export opens a window with everything about the file, and remembers the choices:

- **Video**: MP4 (H.264, H.265, AV1), MOV (H.264, H.265) or WebM (VP9, AV1), from 480p to 4K and from 24 to 60 fps. The scene is drawn at the size you choose, so text and shapes are sharp in 4K even if the project is smaller. Quality has four steps or a bitrate of your own.
- **GIF**: up to 720p and 25 fps, with its own colours for each frame. Transparent projects can stay transparent.
- **Sound only**: MP3, M4A, WAV or OGG. MP3s are written by the [LAME encoder](https://lame.sourceforge.io/) (LGPL), through [@mediabunny/mp3-encoder](https://www.npmjs.com/package/@mediabunny/mp3-encoder) (MPL-2.0).
- **Part of the video**: drag the ends, or use the playhead or the selected clips.
- **Cover**: any frame or a picture of yours. It is saved with the project, shown in the project list, put inside MP4 and MOV files, and can be downloaded as a JPG or used as the first frame.

Transparency is kept in WebM with VP9 and in GIFs; elsewhere it turns black. Which codecs can be written depends on the browser and the graphics card, and the ones that can't are greyed out. The code is in `apps/web/src/export`.

## Why?

- **Privacy**: Your videos stay on your device
- **Free features**: Most basic CapCut features are now paywalled 
- **Simple**: People want editors that are easy to use - CapCut proved that

## Project Structure

- `apps/web/`: Next.js web application
- `apps/desktop/`: Native desktop app built with GPUI (in progress)
- `rust/`: Platform-agnostic core: GPU compositor, effects, masks, and WASM bindings. We're actively migrating business logic here from TypeScript.
- `docs/`: Architecture and subsystem documentation

## Getting Started

### Prerequisites

- [Bun](https://bun.sh/docs/installation)
- [Docker](https://docs.docker.com/get-docker/) and [Docker Compose](https://docs.docker.com/compose/install/)

> **Note:** Docker is optional but recommended for running the local database and Redis. If you only want to work on frontend features, you can skip it.

### Setup

1. Fork and clone the repository

2. Copy the environment file:

   ```bash
   # Unix/Linux/Mac
   cp apps/web/.env.example apps/web/.env.local

   # Windows PowerShell
   Copy-Item apps/web/.env.example apps/web/.env.local
   ```

3. Start the database and Redis:

   ```bash
   docker compose up -d db redis serverless-redis-http
   ```

4. Install dependencies and start the dev server:

   ```bash
   bun install
   bun dev:web
   ```

The application will be available at [http://localhost:3000](http://localhost:3000).

The `.env.example` has sensible defaults that match the Docker Compose config — it should work out of the box.

### Desktop setup

Desktop is opt-in. If you're only working on the web app, skip this entirely.

If you want to get ready for `apps/desktop`, see [`apps/desktop/README.md`](apps/desktop/README.md). It's a two-step setup: Rust toolchain first, then desktop native dependencies.

### Local WASM development

Only needed if you're editing `rust/wasm` and want the web app to use your local build instead of the published package.

**Prerequisites** — install these once before anything else:

```bash
# Rust toolchain
curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh

# build the WASM package
cargo install wasm-pack

# reruns the build on file changes, used by bun dev:wasm
cargo install cargo-watch
```

1. Build the package once from the repo root:

   ```bash
   bun run build:wasm
   ```

2. Register the generated package for linking:

   ```bash
   cd rust/wasm/pkg
   bun link
   ```

3. Link `apps/web` to the local package:

   ```bash
   cd apps/web
   bun link opencut-wasm
   ```

4. Rebuild on changes while you work:

   ```bash
   bun dev:wasm
   ```

To switch `apps/web` back to the published package, run:

```bash
cd apps/web
bun add opencut-wasm
```

### Self-Hosting with Docker

To run everything (including a production build of the app) in Docker:

```bash
docker compose up -d
```

The app will be available at [http://localhost:3100](http://localhost:3100).

## Contributing

We welcome contributions! While we're actively developing and refactoring certain areas, there are plenty of opportunities to contribute effectively.

**🎯 Focus areas:** Timeline functionality, project management, performance, bug fixes, and UI improvements outside the preview panel.

**⚠️ Avoid for now:** Preview panel enhancements (fonts, stickers, effects) and export functionality - we're refactoring these with a new binary rendering approach.

See our [Contributing Guide](.github/CONTRIBUTING.md) for detailed setup instructions, development guidelines, and complete focus area guidance.

**Quick start for contributors:**

- Fork the repo and clone locally
- Follow the setup instructions in CONTRIBUTING.md
- Working on `apps/desktop`? See [`apps/desktop/README.md`](apps/desktop/README.md) for setup
- Create a feature branch and submit a PR

## License

[MIT LICENSE](LICENSE)

---

![Star History Chart](https://api.star-history.com/svg?repos=opencut-app/opencut&type=Date)

