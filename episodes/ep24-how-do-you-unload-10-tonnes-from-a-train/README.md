# How Do You Unload 10 Tonnes From a Train? 🏗️

1080x1920, 60 fps, 51.04 s (DUR in src/words.js).

## Rebuild (from this folder)
    cd tools && npm install && cd ..
    node tools/render.mjs . events
    node tools/render.mjs . video --fps 60 --workers 4 --out out/video.mp4
    python mix.py
    ffmpeg -i out/video.mp4 -i out/mix.wav -af loudnorm=I=-14:TP=-1.5 -ar 48000 -c:v libx264 -crf 19 -preset slow -c:a aac -b:a 256k -shortest -movflags +faststart unload-10-tonnes-from-a-train.mp4

Set CHROME to the Chrome path if it is not /usr/bin/google-chrome.

Stills for checking: node tools/render.mjs . stills 2.7 4.6 10 12.9 15.9 20.4 23.8 26.8 28.2 30.6 32.2 34 37.7 40.3 43 46 47.5 --out stills
Camera test: add --q "ssaa=1&cam=px,py,pz,tx,ty,tz,fov" to stills.

Text: src/timeline.js (subtitles, title card, end card); tags, pills, arrows and notes in src/main.js. Facts: FACTS.md.

## Scenes (the last live block of src/main.js)
- Phrase 0: wagon with the 10 t crate rolls into the bay; question mark.
- Phrase 1: title card over the complete crane.
- Phrases 2-3: crate close-up: weight, size, lifting points; then cargo plus lifting gear.
- Phrase 4: the crane with its 15 t plates.
- Phrases 5-6: columns and runway rails, then end carriages, bridge girders, trolley and hoist.
- Phrase 7: load test with test weights.
- Phrase 8: wheels chocked; hook brought over the centre of the load.
- Phrase 9: slings attached; small trial lift.
- Phrases 10-12: full lift with the area below clear, travel by trolley and bridge, set down on supports.
- Phrase 13: wide view of the empty wagon and the placed cargo.
- Phrase 14: logo end card.

Code from earlier films sits in block comments, never-called OLD* functions or hidden parts.
