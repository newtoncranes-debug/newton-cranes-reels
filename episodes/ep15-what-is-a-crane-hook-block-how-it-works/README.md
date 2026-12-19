# Episode 15 — What Is a Crane Hook Block? 🏗️ | How It Works

Final film: eot-crane-hook-block.mp4 (1080x1920, 60 fps, 45.5 s).

## Rebuild (Git Bash, from this folder)
    cd tools && npm install && cd ..
    CHROME="/c/Program Files/Google/Chrome/Application/chrome.exe" node tools/render.mjs . events
    CHROME="/c/Program Files/Google/Chrome/Application/chrome.exe" node tools/render.mjs . video --fps 60 --workers 2 --out out/video.mp4
    python mix.py
    ffmpeg -i out/video.mp4 -i out/mix.wav -af loudnorm=I=-14:TP=-1.5 -ar 48000 -c:v libx264 -crf 19 -preset slow -c:a aac -b:a 256k -shortest -movflags +faststart eot-crane-hook-block.mp4

Stills for checking: node tools/render.mjs . stills 1.5 7 10.8 14.3 16.6 18.4 20.3 22.4 24.8 28 31 33.6 36 37.5 39.5 41 43 --out stills
Camera test: add --q "ssaa=1&cam=px,py,pz,tx,ty,tz,follow,fov" to stills.
Text is in src/timeline.js (subtitles, cards) and the tags in src/main.js. Facts behind every on-screen claim: FACTS.md.

Scene: the crane and hook block (from Ep 13/14) for the hook, "Meet the hook block", the hoisting system, the load connection and the payoff. A separate exploded hook block (hook, latch, sheaves, bearings, housing plates, crosshead, rope) is built away from the crane at z = -60 and shown in phrases 4, 5 and 7, cut in and out with a short dip to dark (CUTS in src/main.js). The Ep 14 chain hoist code is still in main.js but hidden; the old motion and render blocks are commented out.

Word timing is in src/words.js (voiceover already aligned, 10 phrases, 45.48 s); not regenerated.
