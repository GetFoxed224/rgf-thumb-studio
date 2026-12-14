# RGF Thumb Studio

A YouTube thumbnail maker that runs on PC (Chrome/Edge) and Android (Chrome) and installs as an app.
Text is drawn by code, so a style looks the same every time. No AI changes your photo.

## Use it on this PC
    node tools/serve.js
Then open http://localhost:8787. In Chrome/Edge, use the install icon in the address bar to make it an app.

## Use it on Android
Android needs the app on an https web address (for example GitHub Pages or Netlify, both free).
Open that address in Chrome, then menu > "Add to Home screen" / "Install app".
Your photos, library, styles and templates stay on each device. Nothing is uploaded.

## Use it on iPhone / iPad
Open the same address in **Safari**, tap Share > "Add to Home Screen". Open it from the home-screen icon.
Export opens the share sheet: pick "Save Image" to put the thumbnail in Photos.
The home-screen app keeps its own library, separate from the Safari tab, so use the home-screen icon every time.

## Moving your library between PC and phone
Save tab > "Back up library" makes one file. On the other device: Save tab > "Load backup".

## Controls
- PC: drag to move. Mouse wheel = size. Shift+wheel = turn. Corner squares = size. Top dot = turn.
  Arrow keys = nudge (Shift = 10px). Ctrl+Z / Ctrl+Y = undo / redo. Ctrl+D = duplicate. Del = delete.
  Paste (Ctrl+V) or drop a picture to use it as the photo.
- Android: drag with one finger. Pinch = size and turn together. Double-tap text to edit it.
- Both: hold on an object in the photo for half a second to cut it out (sticker style).
  In the cut-out window: + Add / - Remove = tap parts in or out. Box = drag around the whole object (most reliable).
  Bigger / Smaller = switch between the model's guesses (part vs whole thing).
  Paint / Erase = colour-edge brush: start the stroke on the colour you want (or want gone); it stops at edges.
  "Plain brush" paints exactly. Tighten edge trims the background rim. Stray specks and tiny holes are cleaned up automatically.
  Undo steps back. Save it with a name and tags.

## Crop
Select a picture on the thumbnail, then Library tab > Crop: cut left/right/top/bottom.

## Cut-out tool
Uses the SlimSAM "Segment Anything" model (Apache-2.0) through transformers.js. It runs on your device.
The first use downloads about 15-40 MB from Hugging Face. After that it is cached and works offline.

## Files
- index.html, styles.css, app.js: the app
- sw.js, manifest.webmanifest, icon*: install/offline support
- tools/serve.js: local test server. tools/make-icons.js: rebuilds the PNG icons

## Android app

`android/` builds an installable APK of the same app (the web files are packed inside, so it works offline).

- Pictures you export go to **Pictures/RGF Thumb Studio** (shows in the Gallery); backups go to **Download/RGF Thumb Studio**.
- **Share** opens Android's share menu. Sharing a picture *to* RGF Thumb Studio from the Gallery opens it as the photo.
- The cut-out tool's heavy step runs natively (ONNX Runtime, 64-bit, all CPU cores), because many handhelds have an old 32-bit web engine that runs out of memory.
- Build: `cd android` then `gradle assembleRelease` (Gradle 9.4+, Android Studio's Java). Output: `android/app/build/outputs/apk/release/`.
- Signing key: `android/rgf-release.jks` + `android/keystore.properties` (not in git). **Back these up.** Updates to an installed app must be signed with the same key.

## Third-party
- `vendor/heic-to.js`: [heic-to](https://github.com/hoppergee/heic-to) 1.6.7 with libheif, LGPL-3.0 (see `vendor/heic-to-LICENSE.txt`). Loaded only to open iPhone HEIC photos in browsers that cannot read them.
