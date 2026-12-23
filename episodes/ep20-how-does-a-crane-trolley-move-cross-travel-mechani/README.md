# Episode 20 — How Does a Crane Trolley Move? 🏗️ | Cross Travel Mechanism Explained | Episode 20

1080x1920, 60 fps, 45.54 s (DUR in src/words.js).

## Rebuild (from this folder)
    cd tools && npm install && cd ..
    node tools/render.mjs . events
    node tools/render.mjs . video --fps 60 --workers 4 --out out/video.mp4
    python mix.py
    ffmpeg -i out/video.mp4 -i out/mix.wav -af loudnorm=I=-14:TP=-1.5 -ar 48000 -c:v libx264 -crf 19 -preset slow -c:a aac -b:a 256k -shortest -movflags +faststart eot-crane-cross-travel.mp4

Set CHROME to the Chrome path if it is not /usr/bin/google-chrome.

Stills for checking: node tools/render.mjs . stills 0.4 2.6 7 13 17 18.4 22.9 25.4 28.5 31.7 37.7 40.6 42.5 --out stills
Camera test: add --q "ssaa=1&cam=px,py,pz,tx,ty,tz,follow,fov" to stills.

Text: src/timeline.js (subtitles, title card, end card, recap panel); tags, arrows and notes in src/main.js. Facts: FACTS.md.

## Scenes (src/main.js)
- Phrases 0-1: the trolley and hook cross the bridge while the bridge stays still; title card.
- Phrases 2-3: the trolley with the hoist, then the trolley crossing the girders.
- Phrase 4: zoom to the cross-travel motor and gearbox, then the exploded drive (`drv`, `drivePose`).
- Phrase 5: exploded drive turning the wheel, then the driven trolley wheel on its rail.
- Phrase 6: side view, trolley and hook moving together (`TX`).
- Phrase 7: view from above, long travel and cross travel (`BZ`, `TX`).
- Phrases 8-9: recap panel, then the logo end card.

Code from earlier episodes sits in block comments, never-called OLD* functions or hidden parts.
