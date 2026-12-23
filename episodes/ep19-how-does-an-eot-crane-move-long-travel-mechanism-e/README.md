# Episode 19 — How Does an EOT Crane Move? 🏗️ | Long Travel Mechanism Explained | Episode 19

1080x1920, 60 fps, 46.18 s (DUR in src/words.js).

## Rebuild (from this folder)
    cd tools && npm install && cd ..
    node tools/render.mjs . events
    node tools/render.mjs . video --fps 60 --workers 4 --out out/video.mp4
    python mix.py
    ffmpeg -i out/video.mp4 -i out/mix.wav -af loudnorm=I=-14:TP=-1.5 -ar 48000 -c:v libx264 -crf 19 -preset slow -c:a aac -b:a 256k -shortest -movflags +faststart eot-crane-long-travel.mp4

Set CHROME to the Chrome path if it is not /usr/bin/google-chrome.

Stills for checking: node tools/render.mjs . stills 0 3 9.5 14.5 17.2 21.7 25.9 29 31.6 32.8 37 40.5 45.5 --out stills
Camera test: add --q "ssaa=1&cam=px,py,pz,tx,ty,tz,follow,fov" to stills.

Text: src/timeline.js (subtitles, title card, end card, recap panel); tags, arrows and notes in src/main.js. Facts: FACTS.md.

## Scenes (src/main.js)
- Phrases 0-1: the whole crane travels on its runway; title card.
- Phrase 2: zoom to the long-travel motor on an end carriage.
- Phrases 3-4: exploded drive (motor, gearbox, shaft, wheel, rail), built away from the crane (`drv`, `drivePose`).
- Phrase 5: wheel on rail, then the whole crane forward and backward (`BZ`).
- Phrase 6: view from above, 2 driven and 2 non-driven wheels.
- Phrase 7-8: recap panel, then the logo end card.

Code from earlier episodes sits in block comments, never-called OLD_* functions or hidden parts.
