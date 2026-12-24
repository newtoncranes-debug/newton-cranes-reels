# Episode 22 — Why Doesn't a Crane Load Twist the Rope? 🏗️ | Swivel Hook Explained | Episode 22

1080x1920, 60 fps, 42.34 s (DUR in src/words.js).

## Rebuild (from this folder)
    cd tools && npm install && cd ..
    node tools/render.mjs . events
    node tools/render.mjs . video --fps 60 --workers 4 --out out/video.mp4
    python mix.py
    ffmpeg -i out/video.mp4 -i out/mix.wav -af loudnorm=I=-14:TP=-1.5 -ar 48000 -c:v libx264 -crf 19 -preset slow -c:a aac -b:a 256k -shortest -movflags +faststart eot-swivel-hook.mp4

Set CHROME to the Chrome path if it is not /usr/bin/google-chrome.

Stills for checking: node tools/render.mjs . stills 2.2 4.6 7 13.3 16.4 18.4 20.4 21.6 26 29.4 33 37 40 --out stills
Camera test: add --q "ssaa=1&cam=px,py,pz,tx,ty,tz,fov" to stills.

Text: src/timeline.js (subtitles, title card, end card); tags, pills, arrows and notes in src/main.js. Facts: FACTS.md.

## Scenes (the Episode 22 block at the end of src/main.js)
- Phrase 0: crane holding a turning load, then the marked what-if view of ropes winding together.
- Phrases 1-2: title card over the crane, zoom into the hook block.
- Phrases 3-5: cut-away hook block: shank, nut, thrust bearing; hook turning while the block stays still.
- Phrase 6: the load turns; block and ropes stay steady.
- Phrase 7: spaced rope parts between the hook block sheaves and the drum.
- Phrase 8: simplified rotation-resistant wire rope.
- Phrases 9-10: the crane with the load turning, then the logo end card.

The hook block is built by `makeBlock` (one for the close-ups, one for the what-if view); the hoist comes from `makeHoist`.

Code from earlier episodes sits in block comments, never-called OLD* functions or hidden parts.
