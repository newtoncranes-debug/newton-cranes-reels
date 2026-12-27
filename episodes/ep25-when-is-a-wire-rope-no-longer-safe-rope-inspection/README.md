# When Is a Wire Rope No Longer Safe? 🏗️ | Rope Inspection Explained | Episode 24

1080x1920, 60 fps, 46.86 s (DUR in src/words.js).

## Rebuild (from this folder)
    cd tools && npm install && cd ..
    node tools/render.mjs . events
    node tools/render.mjs . video --fps 60 --workers 4 --out out/video.mp4
    python mix.py
    ffmpeg -i out/video.mp4 -i out/mix.wav -af loudnorm=I=-14:TP=-1.5 -ar 48000 -c:v libx264 -crf 19 -preset slow -c:a aac -b:a 256k -shortest -movflags +faststart wire-rope-inspection.mp4

Set CHROME to the Chrome path if it is not /usr/bin/google-chrome.

Stills for checking: node tools/render.mjs . stills 1 3.3 5.5 11.5 16.6 18.95 21.9 24.9 29.3 32.4 33.8 36.3 39.2 40.2 41.6 43.6 --out stills
Camera test: add --q "ssaa=1&cam=px,py,pz,tx,ty,tz,fov" to stills.

Text: src/timeline.js (subtitles, title card, end card); tags, pills, checklist, stamp and notes in src/main.js. Facts: FACTS.md.

## Scenes (the last live block of src/main.js)
- Phrase 0: crane lifting steel; zoom into the rope; question mark.
- Phrase 1: title card over the complete crane.
- Phrases 2-3: rope close-up; top opens into strands and wires.
- Phrase 4: broken wires spring out.
- Phrase 5: healthy and worn rope side by side.
- Phrase 6: rust, with a cutaway showing the inner wires and core.
- Phrase 7: kink.
- Phrase 8: crushed rope and birdcage side by side.
- Phrase 9: inspector at the rope, then gauge and checklist.
- Phrases 10-11: removed from service, new rope fitted, pull out to the crane.
- Phrase 12: logo end card.

The rope close-ups are built away from the crane (ropeModel in src/main.js); each damaged shape is a morph target.
Code from earlier films sits in block comments, never-called OLD* functions or hidden parts.
