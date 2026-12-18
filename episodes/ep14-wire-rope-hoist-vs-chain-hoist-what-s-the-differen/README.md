# Episode 14 — Wire Rope Hoist vs Chain Hoist 🏗️ | What's the Difference?

Final film: eot-wire-rope-vs-chain-hoist.mp4 (1080x1920, 60 fps, 50.6 s).

## Rebuild (Git Bash, from this folder)
    cd tools && npm install && cd ..
    CHROME="/c/Program Files/Google/Chrome/Application/chrome.exe" node tools/render.mjs . events
    CHROME="/c/Program Files/Google/Chrome/Application/chrome.exe" node tools/render.mjs . video --fps 60 --workers 2 --out out/video.mp4
    python mix.py
    ffmpeg -i out/video.mp4 -i out/mix.wav -af loudnorm=I=-14:TP=-1.5 -ar 48000 -c:v libx264 -crf 19 -preset slow -c:a aac -b:a 256k -shortest -movflags +faststart eot-wire-rope-vs-chain-hoist.mp4

Stills for checking: node tools/render.mjs . stills 1 4.5 7.5 13.5 16.3 19 21.2 23.5 27 28.8 31 35 38 40 41.8 44.6 47 --out stills
Camera test: add --q "ssaa=1&cam=px,py,pz,tx,ty,tz,follow,fov" to stills.
Text is in src/timeline.js (subtitles, cards) and the tags in src/main.js. Facts behind every on-screen claim: FACTS.md.

Scene: the crane's wire rope hoist (from Ep 13) at x = -2 and a new monorail chain hoist at x = 4, z = 3.4 (pocket wheel, instanced load chain, chain bag, crate). It pops in on "chain?". Hook heights are keyframed in HY / HC in src/main.js.

Word timing is in src/words.js (voiceover already aligned, 11 phrases, 50.59 s); not regenerated.
