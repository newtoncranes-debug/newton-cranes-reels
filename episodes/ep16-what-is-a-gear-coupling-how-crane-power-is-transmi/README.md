# Episode 16 — What Is a Gear Coupling? ⚙️ | How Crane Power Is Transmitted

Final film: eot-gear-coupling.mp4 (1080x1920, 60 fps, 42.8 s).

## Rebuild (Git Bash, from this folder)
    cd tools && npm install && cd ..
    CHROME="/c/Program Files/Google/Chrome/Application/chrome.exe" node tools/render.mjs . events
    CHROME="/c/Program Files/Google/Chrome/Application/chrome.exe" node tools/render.mjs . video --fps 60 --workers 2 --out out/video.mp4
    python mix.py
    ffmpeg -i out/video.mp4 -i out/mix.wav -af loudnorm=I=-14:TP=-1.5 -ar 48000 -c:v libx264 -crf 19 -preset slow -c:a aac -b:a 256k -shortest -movflags +faststart eot-gear-coupling.mp4

Stills for checking: node tools/render.mjs . stills 0.5 2.4 3.3 4.2 8 12.2 13.5 15.5 17 19.2 20.1 21.3 23 27.5 28.6 30.5 32.6 33.6 35.6 36.8 38.4 40.5 --out stills
Camera test: add --q "ssaa=1&cam=px,py,pz,tx,ty,tz,follow,fov" to stills.
Text is in src/timeline.js (subtitles, cards) and the tags in src/main.js. Facts behind every on-screen claim: FACTS.md.

Scene: the crane (from Ep 13-15) with a small gear coupling added between the hoist motor and gearbox (motor moved out .35), a travelling bridge (BZ in src/main.js) and a hoist that moves. A separate exploded gear coupling (two shafts, two toothed hubs, two flanged sleeve halves with internal teeth) is built away from the crane at z = -60 and shown from phrase 3 to phrase 6, cut in and out with a short dip to dark (CUTS in src/main.js). Phrase 4 explodes it, phrase 6 tilts the upper shaft and hub about 5.5 degrees (exaggerated). Older Ep 14/15 code (chain hoist, hook block hero) is still in main.js but hidden or commented out.

Word timing is in src/words.js (voiceover already aligned, 10 phrases, 42.84 s); not regenerated.
