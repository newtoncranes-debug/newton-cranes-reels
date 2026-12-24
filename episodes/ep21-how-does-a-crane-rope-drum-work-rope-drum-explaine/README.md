# Episode 21 — How Does a Crane Rope Drum Work? 🏗️ | Rope Drum Explained | Episode 21

1080x1920, 60 fps, 47.30 s (DUR in src/words.js).

## Rebuild (from this folder)
    cd tools && npm install && cd ..
    node tools/render.mjs . events
    node tools/render.mjs . video --fps 60 --workers 4 --out out/video.mp4
    python mix.py
    ffmpeg -i out/video.mp4 -i out/mix.wav -af loudnorm=I=-14:TP=-1.5 -ar 48000 -c:v libx264 -crf 19 -preset slow -c:a aac -b:a 256k -shortest -movflags +faststart eot-crane-rope-drum.mp4

Set CHROME to the Chrome path if it is not /usr/bin/google-chrome.

Stills for checking: node tools/render.mjs . stills 0.4 2.6 8 12.6 15.9 18.9 21.8 23 26.5 28.3 34 35.6 38.7 40.3 41.6 45 --out stills
Camera test: add --q "ssaa=1&cam=px,py,pz,tx,ty,tz,fov" to stills.

Text: src/timeline.js (subtitles, title card, end card); tags, pills, arrows and notes in src/main.js. Facts: FACTS.md.

## Scenes (the Episode 21 block at the end of src/main.js)
- Phrases 0-1: the complete crane lifts the steel bundle; title card.
- Phrase 2: zoom to the hoist on the trolley, drum highlighted.
- Phrases 3-4: close-up hoist: drum and stored rope, then motor and gearbox turning the drum.
- Phrases 5-6: rope winds on and the hook rises; drum reverses and the hook lowers to its lowest point.
- Phrase 7: mirrored spiral grooves.
- Phrase 8: turns left on the drum and the clamped rope end.
- Phrase 9: brake closes on the motor shaft disc, then the full hoist holding the load.
- Phrases 10-11: the whole crane again, then the logo end card.

The drum, drive and brake are built by `makeHoist` (one copy on the crane trolley, one away from the crane for the close-ups). `NH` sets the turns on the drum; hook height and rope take-off points follow from it.

Code from earlier episodes sits in block comments, never-called OLD* functions or hidden parts.
