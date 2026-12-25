# Episode 23 — How Can One Workstation Have Its Own Crane? 🏗️ | Jib Crane Explained | Episode 23

1080x1920, 60 fps, 42.30 s (DUR in src/words.js).

## Rebuild (from this folder)
    cd tools && npm install && cd ..
    node tools/render.mjs . events
    node tools/render.mjs . video --fps 60 --workers 4 --out out/video.mp4
    python mix.py
    ffmpeg -i out/video.mp4 -i out/mix.wav -af loudnorm=I=-14:TP=-1.5 -ar 48000 -c:v libx264 -crf 19 -preset slow -c:a aac -b:a 256k -shortest -movflags +faststart eot-jib-crane.mp4

Set CHROME to the Chrome path if it is not /usr/bin/google-chrome.

Stills for checking: node tools/render.mjs . stills 1.5 5.5 11 13.8 16.7 17.6 20.7 23.9 28.9 30.9 32.3 34.8 36.6 37.4 39.3 --out stills
Camera test: add --q "ssaa=1&cam=px,py,pz,tx,ty,tz,fov" to stills.

Text: src/timeline.js (subtitles, title card, end card); tags, pills, arrows and notes in src/main.js. Facts: FACTS.md.

## Scenes (the Episode 23 block at the end of src/main.js)
- Phrase 0: overhead crane busy with a steel bundle; worker waiting at a machine.
- Phrase 1: title card over the bay.
- Phrases 2-4: pillar jib appears; arm, then pillar highlighted; short cut to a wall-mounted jib on "or fixed to a wall".
- Phrase 5: hoist trolley moving along the arm.
- Phrase 6: arm swinging about the pivot.
- Phrase 7: top view drawing the hook's reach; the arm stops before the column.
- Phrase 8: the part is lifted from a pallet, swung to the machine and guided into place.
- Phrase 9: wide view, overhead crane free for other jobs; then the wall-jib comparison.
- Phrases 10-11: both cranes working, then the logo end card.

Both jibs are built by `makeJib(prefix, parent, pivot, wall)`; the overhead hoist comes from `makeHoist`.

Code from earlier episodes sits in block comments, never-called OLD* functions or hidden parts.
