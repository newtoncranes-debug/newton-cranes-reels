# Episode 18 — Motor vs Gearbox ⚙️ | What's the Difference? | Crane Engineering Explained

Final film: eot-motor-vs-gearbox.mp4 (1080x1920, 60 fps, 51.5 s).

## Rebuild (Git Bash, from this folder)
    cd tools && npm install && cd ..
    CHROME="/c/Program Files/Google/Chrome/Application/chrome.exe" node tools/render.mjs . events
    CHROME="/c/Program Files/Google/Chrome/Application/chrome.exe" node tools/render.mjs . video --fps 60 --workers 2 --out out/video.mp4
    python mix.py
    ffmpeg -i out/video.mp4 -i out/mix.wav -af loudnorm=I=-14:TP=-1.5 -ar 48000 -c:v libx264 -crf 19 -preset slow -c:a aac -b:a 256k -shortest -movflags +faststart eot-motor-vs-gearbox.mp4

Stills for checking: node tools/render.mjs . stills 1 3.8 6.5 12.8 15.5 18.5 22 25 27.8 29.5 31.8 33.2 35.5 37.5 40 41 43.5 45 49 --out stills
Camera test: add --q "ssaa=1&cam=px,py,pz,tx,ty,tz,follow,fov" to stills.
Text is in src/timeline.js (subtitles, cards) and the tags in src/main.js. Facts behind every on-screen claim: FACTS.md.

Scene: the crane (hoist motor, gearbox, drum; end-carriage drive) for the hook, "let's understand", "think of it this way", the hoisting / travelling phrase and the payoff. Two hero models are built away from the crane at z = -60 and cut in with a short dip to dark (CUTS in src/main.js): a finned electric motor (phrases 3-5) and a single-stage reduction gearbox (phrases 6-7: closed housing, cover and walls separate on "comes in", 12-tooth input gear meshing with a 48-tooth output gear, speed bars 1200 / 300 RPM labelled illustrative). Code from earlier episodes (coupling hero, old motion, old render) sits in block comments / never-called OLD_* functions in main.js.

The title card says EPISODE 18 to match the voiceover ("Welcome to Episode 18"). Word timing is in src/words.js (voiceover already aligned, 12 phrases, 51.5 s); not regenerated.
