# Episode 18 — Motor vs Gearbox ⚙️ | What's the Difference? | Crane Engineering Explained

Final film: eot-motor-vs-gearbox.mp4 (1080x1920, 60 fps, 49.3 s). Not rendered yet.

## Rebuild (Git Bash, from this folder)
    cd tools && npm install && cd ..
    CHROME="/c/Program Files/Google/Chrome/Application/chrome.exe" node tools/render.mjs . events
    CHROME="/c/Program Files/Google/Chrome/Application/chrome.exe" node tools/render.mjs . video --fps 60 --workers 2 --out out/video.mp4
    python mix.py
    ffmpeg -i out/video.mp4 -i out/mix.wav -af loudnorm=I=-14:TP=-1.5 -ar 48000 -c:v libx264 -crf 19 -preset slow -c:a aac -b:a 256k -shortest -movflags +faststart eot-motor-vs-gearbox.mp4

Stills for checking: node tools/render.mjs . stills 2 4.3 8 11.9 13.2 15.6 19 20.5 24.8 26.2 28.4 31.9 34.7 35.5 38.4 40 41.6 42.4 44.3 47.6 --out stills
Camera test: add --q "ssaa=1&cam=px,py,pz,tx,ty,tz,follow,fov" to stills.
Text is in src/timeline.js (subtitles, cards) and the tags in src/main.js. Facts behind every on-screen claim: FACTS.md.

Scene: the crane (hoist motor, gearbox, drum; end-carriage drive) for the hook, "let's understand", "think of it this way", the hoisting / travelling phrase and the payoff. Two hero models are built away from the crane at z = -60 and cut in with a short dip to dark (CUTS in src/main.js): a finned electric motor (phrases 3-5) and a single-stage reduction gearbox (phrases 6-7: closed housing, cover and walls separate on "comes in", 12-tooth input gear meshing with a 48-tooth output gear, speed bars 1200 / 300 RPM labelled illustrative). Code from other episodes sits in block comments / never-called OLD_* functions in main.js.

Word timing is in src/words.js (12 phrases, 49.3 s); not edited.
