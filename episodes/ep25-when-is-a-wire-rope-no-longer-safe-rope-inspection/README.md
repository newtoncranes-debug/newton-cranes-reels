# When Is a Wire Rope No Longer Safe? 🏗️ | Rope Inspection Explained | Episode 24

1080x1920, 60 fps, 45.26 s (DUR in src/words.js). The folder is numbered ep25; the script and title say Episode 24.

## Rebuild (from this folder)
    cd tools && npm install && cd ..
    node tools/render.mjs . events
    node tools/render.mjs . video --fps 60 --workers 4 --out out/video.mp4
    python mix.py
    ffmpeg -i out/video.mp4 -i out/mix.wav -af loudnorm=I=-14:TP=-1.5 -ar 48000 -c:v libx264 -crf 19 -preset slow -c:a aac -b:a 256k -shortest -movflags +faststart when-is-a-wire-rope-no-longer-safe.mp4

Set CHROME to the Chrome path if it is not /usr/bin/google-chrome.

Stills for checking: node tools/render.mjs . stills 3 6.5 11.9 16.3 18.3 21.2 22.5 24 26.3 28.3 30.7 32.6 34 35.8 36.9 39.6 44.5 --out stills
Camera test: add --q "ssaa=1&cam=px,py,pz,tx,ty,tz,fov" to stills.

Text: src/timeline.js (subtitles, title card, checklist, end card); tags, pills and notes in src/main.js. Facts: FACTS.md.

## Scenes (the last live block of src/main.js)
- Phrase 0: crane lifts a steel bundle; camera closes on the rope; question mark.
- Phrase 1: title card over the crane.
- Phrase 2: move in on the rope.
- Phrase 3: rope model, end opened into strands and wires.
- Phrases 4-8: broken wires; healthy beside worn; rust and cutaway; kink; crushing and birdcage.
- Phrase 9: inspector at the lowered hook block; gauge and checklist.
- Phrase 10: failed rope; removed from service; new rope reeved.
- Phrases 11-12: wide view of the crane; logo end card.

Rope models are static geometry built once at load (nothing is rebuilt per frame), far from the bay, and hidden outside their shots.
Code from earlier films sits in block comments, never-called OLD* functions or hidden parts.
