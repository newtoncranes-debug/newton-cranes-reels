# Episode 16 — What Is a Gear Coupling? ⚙️ | How Crane Power Is Transmitted

Final film: eot-gear-coupling.mp4 (1080x1920, 60 fps, 46.9 s).

## Rebuild (Git Bash, from this folder)
    cd tools && npm install && cd ..
    CHROME="/c/Program Files/Google/Chrome/Application/chrome.exe" node tools/render.mjs . events
    CHROME="/c/Program Files/Google/Chrome/Application/chrome.exe" node tools/render.mjs . video --fps 60 --workers 2 --out out/video.mp4
    python mix.py
    ffmpeg -i out/video.mp4 -i out/mix.wav -af loudnorm=I=-14:TP=-1.5 -ar 48000 -c:v libx264 -crf 19 -preset slow -c:a aac -b:a 256k -shortest -movflags +faststart eot-gear-coupling.mp4

Stills for checking: node tools/render.mjs . stills 1 3.8 5 6.8 13.7 14.8 16.5 17.5 19.2 21.2 22.6 25.6 27.8 30.8 33.6 35.9 37 38.5 41 43 45 --out stills
Camera test: add --q "ssaa=1&cam=px,py,pz,tx,ty,tz,follow,fov" to stills.
Text is in src/timeline.js (subtitles, cards) and the tags in src/main.js. Facts behind every on-screen claim: FACTS.md.

Scene: the crane (hook, trolley drive, end-carriage drive) for the hook, the hoisting / travelling phrase and the payoff, where the whole crane works. A separate gear coupling (two shafts, two toothed hubs, two bolted sleeves with internal teeth) is built away from the crane at z = -60 and shown from phrase 2 to phrase 6, cut in and out with a short dip to dark (CUTS in src/main.js). It explodes after "Meet the gear coupling", the sleeves slide on in phrase 4 (teeth engage, sleeve turns see-through) and the shafts tilt in phrase 6. Code from earlier episodes (hook block hero, old motion, old render) sits in never-called OLD_* functions in main.js.

Word timing is in src/words.js (voiceover already aligned, 10 phrases, 46.9 s); not regenerated.
